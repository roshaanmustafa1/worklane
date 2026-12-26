# 02 — Multi-tenant data isolation

Status: **Proposed — pending architecture approval.**

## Decision

**Shared database, shared schema, `tenant_id` on every tenant-owned row, enforced by PostgreSQL Row-Level Security (RLS) with the tenant bound per transaction.** Application-level filtering is the first layer, not the only layer.

Alternatives considered:

| Option                         | Why not (now)                                                                                                                                                                                                        |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database-per-tenant            | Operationally heavy for a SaaS with many small tenants; migrations fan out; pooling per tenant is expensive. Keep as a future "dedicated tenant" tier — the `tenant_id` design does not prevent moving a tenant out. |
| Schema-per-tenant              | Migration fan-out, catalog bloat, Prisma does not support dynamic schemas well.                                                                                                                                      |
| `tenant_id` + app filters only | One missed `where` leaks data. Not acceptable for a commercial product.                                                                                                                                              |

"Tenant" is the isolation unit (the customer account / workspace). Its business name (organization vs workspace) is an open product decision; the database column is `tenant_id` regardless.

## Defence in depth

1. **Request layer (NestJS):** authentication resolves the tenant from the verified token/membership, never from a client-supplied header alone. A guard rejects requests that cannot resolve a tenant for tenant-scoped routes.
2. **Data-access layer:** a single `TenantTransaction` wrapper opens a transaction and runs `SELECT set_config('app.tenant_id', $1, true)` before any query (see 09). Prisma client extensions inject `tenant_id` on create and add it to `where` for reads/updates — useful for performance and clear errors, **not** relied on for safety.
3. **Database RLS:** every tenant table has `ENABLE` + `FORCE ROW LEVEL SECURITY` and policy `tenant_isolation` (`tenant_id = app.current_tenant_id()` for both `USING` and `WITH CHECK`). `app.enable_tenant_rls(tbl)` applies it uniformly.
4. **Referential integrity:** composite `(tenant_id, id)` foreign keys prevent a row in tenant A from referencing a row in tenant B (01).
5. **Roles:** runtime roles are not superusers, do not own tables, and lack `BYPASSRLS`. `FORCE` also subjects the table owner to policies.

## Fail-closed behaviour (tested)

| Situation                                         | Result                                                                  |
| ------------------------------------------------- | ----------------------------------------------------------------------- |
| No tenant set                                     | `app.current_tenant_id()` is NULL → zero rows visible, inserts rejected |
| Tenant A context reading tenant B rows            | zero rows                                                               |
| Tenant A context inserting a row with tenant B id | rejected by `WITH CHECK`                                                |
| Malformed tenant id                               | error (invalid uuid), not "all rows"                                    |
| Reference to another tenant's row                 | FK violation                                                            |

`set_config(..., is_local => true)` scopes the value to the current transaction, so it cannot leak to the next user of a pooled connection. **Never use session-level `SET`/`set_config(..., false)`.**

## Cross-tenant operations

There is no `BYPASSRLS` role in the runtime. Needs are met narrowly:

- **Outbox relay / retention** (`trueteams_worker`): explicit policy `relay_all` on `outbox_events` only; no access to business tables or audit.
- **System jobs that touch many tenants** (billing, digests): enumerate tenant ids from a function/table the job is allowed to read, then run **one transaction per tenant** with the context set. No job runs "across" tenants in a single statement.
- **Support/admin tooling:** impersonation = set the tenant context to the target tenant and record an `audit_log` entry with `actor_type = 'support'`. A separate approved design is required before any role that can read multiple tenants at once.
- **Migrations:** run as `trueteams_owner` through a direct connection; subject to `FORCE RLS` too, so data-fixing migrations must set the tenant context or use an explicit, reviewed policy change.
- **Analytics/BI:** read replica + `trueteams_readonly` with per-tenant context, or an ETL that exports through the outbox. No ad-hoc access to the primary.

## Global tables register

Tables without `tenant_id` are exceptions and must be listed here **and** in `scripts/verify-conventions.sql`.

| Table          | Reason                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------- |
| `inbox_events` | Consumer idempotency ledger; contains only consumer name + event id; worker-only grants. |

Added by `apps/api/prisma/migrations`: `users`, `sessions`, `accounts`, `verifications`, `organizations`, `members` and `invitations` (read by Better Auth before a workspace is known; the API scopes them through membership), and `timers` (one per person across workspaces; ids and a start time only). The reporting role cannot read `sessions`, `accounts` or `verifications`. These await owner review.

Expected future entries (decided with the business schema, not now): `users` (identity spans tenants; login happens before tenant is known), `tenants` (policy by `id = app.current_tenant_id()`; created by setting the new tenant's id as context first), plans/feature catalogues. Each needs explicit review: global tables are outside RLS protection and must hold no tenant content.

## Indexing under tenancy

`tenant_id` is the leading column of every secondary index and every unique constraint on tenant data (a unique name is unique _per tenant_, not globally). See 03.

## Mobile/offline note

Client-generated UUIDv7 ids and idempotency keys (03, 05) let mobile apps retry creates safely. Tenant context is always derived server-side from the credential, never from the payload.
