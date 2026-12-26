# 03 — Indexing and constraint standards

Status: **Proposed — pending architecture approval.**

## Indexing

1. **Tenant first.** Secondary indexes start with `tenant_id`: `(tenant_id, project_id, status)`. A query without a tenant predicate is a bug (RLS adds one anyway, so leading with it lets the planner use the index).
2. **Every FK is indexed** (leading columns match the FK). Enforced by `scripts/verify-conventions.sql`.
3. **Index for a named query.** Each index in a migration carries a comment naming the query/endpoint it serves. No speculative indexes; unused indexes (`pg_stat_user_indexes.idx_scan = 0` after a full business cycle) are removed via expand/contract.
4. **Equality columns first, then range/sort columns.** List endpoints use keyset pagination `(tenant_id, <sort>, id)`; offset pagination is not used on large tables.
5. **Partial indexes** for hot subsets: live rows `WHERE deleted_at IS NULL`, unfinished outbox rows.
6. **Unique constraints on tenant data are per tenant and soft-delete aware:** `CREATE UNIQUE INDEX uq_projects__tenant_key ON projects (tenant_id, key) WHERE deleted_at IS NULL`. Prisma cannot express this; write it in the migration SQL and mark the Prisma field with a comment.
7. **Creating indexes on large tables:** `CREATE INDEX CONCURRENTLY`, alone in its own migration file (see 04).
8. **Text search / trigram / GIN** indexes require a design note (size, write amplification) in the PR.
9. Index count budget: more than ~6 indexes on a write-hot table needs review.

## Constraints

- `NOT NULL` is the default; nullable columns need a stated meaning of NULL.
- `CHECK` constraints for enumerable invariants (`ck_<table>_<rule>`): non-negative counters, `start_date <= end_date`, status/timestamp consistency (`completed_at IS NOT NULL` iff `status = 'done'`), `jsonb_typeof(payload) = 'object'`.
- Uniqueness is expressed as a constraint/unique index, never only as an application check-then-insert (race condition).
- Idempotency: client-retried mutations carry an idempotency key stored in a unique `(tenant_id, key)` index (outbox uses `dedupe_key` this way).
- Adding constraints to large existing tables: add `NOT VALID`, backfill, then `VALIDATE CONSTRAINT` in a separate migration (04).
- Constraint violations map to API errors in one place in NestJS (Prisma `P2002` unique, `P2003` FK, `P2025` not found); handlers must not parse messages.

## Review checklist for a new table

- [ ] `id uuid` PK with `app.uuid_v7()`; `tenant_id NOT NULL`; `UNIQUE (tenant_id, id)`
- [ ] `created_at`/`updated_at` and `app.enable_standard_triggers(...)`
- [ ] `app.enable_tenant_rls(...)` called in the same migration
- [ ] Composite tenant FKs, each FK indexed, `ON DELETE` chosen deliberately
- [ ] Unique constraints are tenant-scoped (and soft-delete aware if applicable)
- [ ] Grants reviewed (default is DML for `trueteams_app`, SELECT for `trueteams_readonly`)
- [ ] `scripts/verify-conventions.sql` returns no rows
