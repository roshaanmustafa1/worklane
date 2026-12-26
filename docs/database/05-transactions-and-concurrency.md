# 05 — Transactions and concurrency

Status: **Proposed — pending architecture approval.**

## Transaction boundaries

- **One use case = one database transaction**, opened in the application service layer (not in controllers, not in repositories). The transaction carries: tenant context, business writes, the outbox event(s), and the audit record. Either all commit or none do.
- Isolation level: **READ COMMITTED** (PostgreSQL default). Use `SERIALIZABLE` only for a documented invariant that cannot be expressed as a constraint or row lock, always with the retry policy below.
- **Never inside a transaction:** HTTP calls, queue publishing, email, file I/O, waiting for user input. Side effects go through the outbox (06).
- Keep transactions short: target < 100 ms, hard ceiling set by role timeouts — `trueteams_app`: `statement_timeout 15s`, `lock_timeout 5s`, `idle_in_transaction_session_timeout 30s`.
- Prisma interactive transactions (`$transaction(async tx => …)`): set explicit `maxWait` (≈2 s) and `timeout` (≈10 s) below the DB limits; use the batch form `$transaction([...])` only for independent statements. All repositories accept the transaction client; code that silently falls back to the global client inside a transaction is a bug.

## Concurrency control

| Need                                                             | Mechanism                                                                                                                                                                                                                                                                                            |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Concurrent edits to the same record by users                     | **Optimistic locking** with `version`. The API sends the version it read (ETag / `If-Match` or body field); update is `UPDATE … WHERE id = $1 AND tenant_id = $2 AND version = $3`; zero rows → 409 Conflict. The trigger `app.bump_version` increments `version` automatically, so no path forgets. |
| Counters, sequences per tenant/project (e.g. task numbers)       | Single atomic statement (`UPDATE … SET next_number = next_number + 1 RETURNING`) on a counter row; never `SELECT max()+1`.                                                                                                                                                                           |
| Queue-like claiming (outbox relay, background jobs)              | `SELECT … FOR UPDATE SKIP LOCKED` with a lease (`locked_until`).                                                                                                                                                                                                                                     |
| Uniqueness / "only one active X"                                 | Unique (partial) index, handle `P2002`; not check-then-insert.                                                                                                                                                                                                                                       |
| Multi-row invariants (reorder, move between lists)               | Row locks taken **in a deterministic order** (ascending `id`) with `FOR UPDATE`; or fractional-index ordering that avoids rewriting siblings.                                                                                                                                                        |
| Cross-process singleton work (migrations, partition maintenance) | `pg_advisory_xact_lock(key)` (transaction-scoped; session-scoped advisory locks are forbidden under transaction pooling).                                                                                                                                                                            |

Pessimistic locks (`FOR UPDATE`) are the exception and need a code comment stating what is being protected and the lock order.

## Retry policy

Retry the **whole transaction** (never a single statement) on:

- `40001` serialization failure and `40P01` deadlock — Prisma error `P2034`.
- Not on unique violations or constraint errors: those are business outcomes.

Max 3 attempts, jittered backoff (e.g. 25 ms, 75 ms, 200 ms). The retried function must be free of external side effects (guaranteed by the outbox rule above). Idempotency keys make client retries of POSTs safe.

## Deadlock avoidance

Fixed lock order (parent before child; sort ids), short transactions, no user input mid-transaction, `lock_timeout` so waiting is bounded. `log_lock_waits = on` in all environments.

## Read patterns

- Reads that must see their own writes run in the same transaction.
- Read replicas (later) are for reporting and eventually-consistent lists only; read-your-writes endpoints use the primary. Replica reads also set the tenant context (RLS applies).
- Large reads stream/paginate by keyset; no unbounded `findMany`.

## Data-race tests

Each concurrency mechanism above gets an integration test against a real PostgreSQL (two concurrent transactions): version conflict returns 409, SKIP LOCKED never hands one event to two relays, counter yields unique numbers.
