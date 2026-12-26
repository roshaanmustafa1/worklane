# TrueTeams database foundation (Category 01-B)

PostgreSQL + Prisma, multi-tenant, serving web now and Android/iOS later. **Architecture status: proposed, awaiting approval.** No business entity schemas exist or should be created until approved.

## Documents

| #   | Document                                                         | Covers                                                |
| --- | ---------------------------------------------------------------- | ----------------------------------------------------- |
| 01  | [Conventions](01-conventions.md)                                 | naming, keys, FKs, timestamps, types, Prisma mapping  |
| 02  | [Multi-tenancy](02-multi-tenancy.md)                             | isolation strategy, RLS, roles, global-table register |
| 03  | [Indexing & constraints](03-indexing-and-constraints.md)         | index/constraint standards, new-table checklist       |
| 04  | [Migrations & rollback](04-migrations-and-rollback.md)           | pipeline, expand/contract, rollback procedure         |
| 05  | [Transactions & concurrency](05-transactions-and-concurrency.md) | boundaries, optimistic locking, retries               |
| 06  | [Transactional outbox](06-transactional-outbox.md)               | table, producer/relay contracts, retention            |
| 07  | [Soft delete, archival, audit](07-soft-delete-archival-audit.md) | deletion model, audit log, retention                  |
| 08  | [Pooling & backup](08-pooling-and-backup.md)                     | pooler topology, sizing, PITR/RPO/RTO                 |
| 09  | [NestJS integration](09-nestjs-integration.md)                   | module layout, transaction primitive, tests           |

Assets live in `infrastructure/database/` (see its README).

## Key decisions (ADR summary)

1. **Shared schema multi-tenancy, `tenant_id` + PostgreSQL RLS (ENABLE + FORCE), tenant bound per transaction via `set_config(..., true)`**; fail-closed; composite `(tenant_id, id)` FKs.
2. **UUIDv7 primary keys** (`app.uuid_v7()`), generated in DB or client; `timestamptz` everywhere; snake_case plural tables.
3. **Four DB roles, none with BYPASSRLS**: `trueteams_owner` (DDL), `trueteams_app` (runtime), `trueteams_worker` (outbox relay, one explicit cross-tenant policy), `trueteams_readonly`.
4. **Prisma Migrate, forward-only**, run as a release step with a direct owner connection; expand/contract; rollback by app rollback, forward-fix, or PITR.
5. **Optimistic locking (`version`, trigger-bumped)** by default; short READ COMMITTED transactions; whole-transaction retry on 40001/40P01.
6. **Transactional outbox** (`SKIP LOCKED` relay with lease, at-least-once, inbox for consumer idempotency).
7. **Soft delete ≠ archive ≠ purge**; append-only, monthly-partitioned **audit log** written in the business transaction.
8. **Transaction-mode pooling**; PITR with RPO ≤ 5 min / RTO ≤ 1 h (proposed); quarterly restore drills.

## Integration dependencies (not implemented yet)

- Final location of Prisma schema/migrations and the database package. `apps/api` is currently a NestJS skeleton; Prisma is not installed.
- Adding `prisma` / `@prisma/client` (and driver adapter if required) — dependency approval is outside this task.
- Root scripts/CI for `migrate deploy`, `verify-conventions.sql`, and the isolation test suite; `.env` handling and ignore rules at repo root.
- Choice of broker/queue for the outbox relay, hosting provider, and Node/PostgreSQL versions in CI.

## Open issues / decisions needed

1. Approve this architecture (blocks business schemas).
2. Tenant business name (organization vs workspace) and the global tables (`users`, `tenants`, plans) policy design.
3. Hosting provider (determines pooler, PITR tooling, replica/HA options) and confirmation of RPO/RTO/retention numbers.
4. Audit retention and erasure approach need legal/compliance review.
5. Platform-level (tenant-less) events and audit records: currently unsupported (`tenant_id NOT NULL`).
6. Prisma major version: confirm pooler flag, driver-adapter requirement, and `CREATE INDEX CONCURRENTLY` behaviour in migrations on the installed version.
7. Support/admin cross-tenant access model (impersonation via context is the proposal).
