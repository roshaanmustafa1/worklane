# 09 — NestJS integration instructions

Status: **Planning guidance; database integration has not been implemented in `apps/api`.** The repository now has `apps/web`, a NestJS skeleton at `apps/api`, and shared packages. Prisma is not installed and schema/migration package placement remains undecided; paths below are proposals.

## 1. Placement (to agree with the monorepo agent)

| Item                       | Proposal                                                                                                                                                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Prisma schema + migrations | `packages/database/prisma/` (shared by API and worker) — or `apps/api/prisma/` if no shared package is created                                                                                                                 |
| Generated client           | exported from `packages/database`; `apps/web` must not import it (server-only)                                                                                                                                                 |
| Foundation migration       | copy `infrastructure/database/migrations/0001_foundation.sql` to `<prisma>/migrations/<timestamp>_foundation/migration.sql`                                                                                                    |
| Convention check           | run `infrastructure/database/scripts/verify-conventions.sql` in CI after `migrate deploy`                                                                                                                                      |
| Prisma deps                | `prisma` (dev) and `@prisma/client` (+ the PostgreSQL driver adapter if the installed major version requires it). **Not installed by this task**; versions to be chosen by the backend agent after reading the installed docs. |

## 2. Environment variables

| Variable                                 | Role / purpose                                                                                  |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                           | `trueteams_app`, through the pooler. Runtime API                                                 |
| `WORKER_DATABASE_URL`                    | `trueteams_worker`. Outbox relay/retention                                                       |
| `DIRECT_URL`                             | `trueteams_owner`, direct. Prisma Migrate and ops scripts only; never present in the API runtime |
| `DB_POOL_MAX`, `DB_STATEMENT_TIMEOUT_MS` | Client pool size / optional tighter timeout                                                     |

Validated at boot with a schema (e.g. zod/`@nestjs/config`); the app refuses to start if `DATABASE_URL` points at the owner role (check `SELECT current_user`) or if `rolbypassrls`/`rolsuper` is true for the connected role. Secrets come from the secret manager; `.env` files are for local dev only and git-ignored.

## 3. Module layout (suggested)

```
DatabaseModule (global)
  PrismaService            – owns the client, onModuleInit/onModuleDestroy ($disconnect), health check
  TenantContext            – AsyncLocalStorage<{ tenantId, actorId, requestId }>; set by TenantGuard/interceptor
  TransactionService       – run(fn, opts) : opens tx, sets tenant, retries 40001/40P01, passes `tx`
  OutboxService            – add(tx, event)
  AuditService             – record(tx, entry)
OutboxRelayModule (worker app only) – claim/publish/retention loops using WORKER_DATABASE_URL
```

Repositories receive `tx` (a `Prisma.TransactionClient`) from the use case; they never call the global client for tenant data.

## 4. The one transaction primitive

```ts
async run<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>, opts?: { isolation?: 'Serializable' }): Promise<T> {
  const { tenantId } = this.ctx.require();            // throws if absent -> 401/403, never "no tenant"
  for (let attempt = 1; ; attempt++) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;   // is_local = true is mandatory
        return fn(tx);
      }, { maxWait: 2000, timeout: 10000, isolationLevel: opts?.isolation });
    } catch (e) {
      if (isRetryable(e) && attempt < 3) { await sleepWithJitter(attempt); continue; }   // P2034 / 40001 / 40P01
      throw mapPrismaError(e);                          // P2002 -> 409, P2003 -> 422, P2025 -> 404, version miss -> 409
    }
  }
}
```

Rules: only `run` is allowed to open transactions for tenant data (lint/code-review rule); no `$queryRawUnsafe`; raw SQL is parameterized and reviewed for tenant/soft-delete filters; `set_config` runs first in every transaction.

Pre-tenant operations (login lookup, tenant creation) use a dedicated `runWithoutTenant`/`runForNewTenant(newTenantId)` that only touches the approved global tables; creating a tenant sets the context to the _new_ tenant id before inserting (so RLS policies still apply).

## 5. Prisma client extensions

- **Tenant extension:** adds `tenantId` to `create` data and to `where` of reads/updates/deletes (clear errors, index use). Not a security boundary.
- **Soft-delete extension:** for models in a `SOFT_DELETE_MODELS` set, default `deletedAt: null` filter; `delete` → update `deletedAt/deletedBy`; opt-out `includeDeleted`.
- **Optimistic lock helper:** `updateWithVersion(model, id, version, data)` → `updateMany({ where: { id, tenantId, version }, data })`; `count === 0` → `ConflictException`.
- Extensions are composed once in `PrismaService`; feature modules never build their own clients.

## 6. Prisma/Postgres gaps to remember

Prisma does not model RLS, triggers, partial unique indexes, CHECK constraints, partitions, or the `app` schema. They live in hand-written SQL inside migrations; the SQL is the source of truth. After editing `schema.prisma`, run `prisma migrate dev --create-only` and review/add SQL before applying. `prisma migrate diff` in CI must be clean.

## 7. Testing requirements

- Integration tests run against a real PostgreSQL 16/17 (container) with the **same roles and migrations** as production; the test client connects as `trueteams_app` (never as owner or superuser — otherwise RLS is silently skipped and tests lie).
- Mandatory isolation suite: tenant A cannot read/update/delete/reference tenant B; no-context requests return nothing; each new tenant table is covered by a generic "every tenant table enforces isolation" test that iterates `pg_class`.
- Concurrency tests per 05; outbox atomicity test (force a failure after the business write → no event row, and vice-versa).

## 8. Operational hooks

- Health: `SELECT 1` through the pool (readiness) and outbox oldest-pending age (alert only).
- Graceful shutdown: stop accepting work, drain in-flight transactions, `$disconnect()`.
- Scheduled jobs (via the worker): outbox retention, `app.ensure_audit_log_partitions(3)` (run as owner role, e.g. from the deploy pipeline), soft-delete purge.
- Log slow queries with request id; never log parameter values for tables containing personal data.
