# 06 — Transactional outbox

Status: **Proposed — pending architecture approval.** DDL implemented in `infrastructure/database/migrations/0001_foundation.sql` and exercised against a real PostgreSQL engine.

## Purpose

Guarantee that a business change and the event announcing it commit atomically, without distributed transactions. The service writes the event row in the **same transaction** as the business rows; a separate relay publishes it to the broker/queue/webhook/notification pipeline. Delivery is **at-least-once**; consumers must be idempotent.

## Table `outbox_events`

| Column                                      | Purpose                                                                        |
| ------------------------------------------- | ------------------------------------------------------------------------------ |
| `id` (uuidv7)                               | Event id — also the idempotency key for consumers                              |
| `seq` (identity)                            | Strict insertion order for the relay; never exposed                            |
| `tenant_id`                                 | Isolation (RLS). No FK, so events outlive tenant deletion                      |
| `aggregate_type`, `aggregate_id`            | Entity the event is about; also the partition/ordering key on the broker       |
| `event_type`, `event_version`               | e.g. `task.created`, schema version of `payload`                               |
| `payload` (jsonb object), `headers` (jsonb) | Event body; headers carry `request_id`, `trace_id`, `actor_id`, `causation_id` |
| `dedupe_key`                                | Optional; unique per tenant — a retried command cannot emit the event twice    |
| `status`                                    | `pending` → `processing` → `published` \| `dead`                               |
| `attempts`, `available_at`, `last_error`    | Retry/backoff state                                                            |
| `locked_by`, `locked_until`                 | Lease held by a relay instance                                                 |
| `occurred_at`, `published_at`, `created_at` | Timing                                                                         |

Indexes: partial relay index `(available_at, seq) WHERE status IN ('pending','processing')`, `published_at` partial for cleanup, `(tenant_id, aggregate_type, aggregate_id, seq)` for diagnostics, partial unique `(tenant_id, dedupe_key)`.

## Privileges

- `trueteams_app`: `SELECT, INSERT` only, under tenant RLS — the business transaction can append, never edit or delete events.
- `trueteams_worker`: `SELECT, UPDATE, DELETE` with the explicit cross-tenant policy `relay_all` on this table only. No access to business tables.
- `trueteams_readonly`: none.

## Producer contract (NestJS)

```ts
// inside the use-case transaction `tx` (tenant context already set)
await tx.task.create({ data })
await tx.outboxEvent.create({
  data: {
    tenantId,
    aggregateType: "task",
    aggregateId: task.id,
    eventType: "task.created",
    eventVersion: 1,
    payload: toPublicEventPayload(task), // explicit allow-list DTO, never the raw row
    headers: { requestId, traceId, actorId },
    dedupeKey: idempotencyKey ?? null,
  },
})
```

Rules: payload is a versioned, explicit contract (no PII beyond what consumers need; no secrets); breaking payload changes bump `event_version`; one helper (`OutboxService.add(tx, event)`) is the only producer API so nobody forgets `headers`.

## Relay contract (worker process, `trueteams_worker`)

Claim a batch with a lease (verified working):

```sql
WITH c AS (
  SELECT id FROM outbox_events
  WHERE (status = 'pending' AND available_at <= now())
     OR (status = 'processing' AND locked_until < now())      -- recover crashed relays
  ORDER BY seq LIMIT $1
  FOR UPDATE SKIP LOCKED)
UPDATE outbox_events o
SET status = 'processing', locked_by = $2, locked_until = now() + interval '60 seconds', attempts = attempts + 1
FROM c WHERE o.id = c.id
RETURNING o.*;
```

Then publish **outside** any DB transaction; on success `UPDATE … SET status='published', published_at=now(), locked_by=NULL, locked_until=NULL`; on failure `SET status='pending', available_at = now() + backoff(attempts), last_error=…`; after `attempts >= 10` (configurable) → `status='dead'` and alert. Backoff: exponential with jitter, capped at 15 min.

- **Ordering:** guaranteed only per aggregate, by publishing with `aggregate_id` as the broker partition key and processing one in-flight event per aggregate where order matters. Global ordering is not promised.
- **Duplicates:** possible (relay crash after publish, before marking). Consumers record `(consumer, event_id)` in `inbox_events` inside their own transaction (`INSERT … ON CONFLICT DO NOTHING`; skip if nothing inserted).
- **Wake-up:** polling every 200–1000 ms is the baseline. `LISTEN/NOTIFY` may be added as a latency optimization only on a **direct** connection (not through a transaction pooler); polling stays as the safety net.
- Relay instances scale horizontally thanks to `SKIP LOCKED`.

## Retention and operations

- Delete `published` rows older than 7 days in batches (`DELETE … WHERE id IN (SELECT id … LIMIT 5000)`), by the worker. `dead` rows are kept until resolved (alerted, replayable by setting `status='pending'`).
- Volume trigger to revisit: sustained > ~1M rows/day → partition by `created_at` like the audit log.
- Metrics/alerts: oldest pending age (alert > 60 s), `dead` count > 0, attempts distribution, table/index bloat.
- Monitor autovacuum on this table; consider per-table autovacuum thresholds (`autovacuum_vacuum_scale_factor = 0.02`) because of high churn.

## Out of scope / open

Platform-level (tenant-less) events, choice of broker, and the consumer inbox for non-worker consumers are not decided here (see README, open issues).
