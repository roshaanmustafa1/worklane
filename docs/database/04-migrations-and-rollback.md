# 04 — Migrations and rollback

Status: **Proposed — pending architecture approval.**

## Principles

- **Prisma Migrate, forward-only, SQL committed to Git.** Prisma has no down migrations; rollback is a _procedure_ (below), not a file.
- The migration history is the only way schema changes. No manual DDL on shared environments, no `prisma db push`, no editing an applied migration.
- **Two credentials:** `DIRECT_URL` (`trueteams_owner`, direct connection, DDL) for migrate; `DATABASE_URL` (`trueteams_app`, pooled) for the app. Migrations never run with the app role; the app never holds DDL rights.
- **Migrations run as a release step, not at application start** (avoids N replicas racing, and failing boots). Command: `prisma migrate deploy` (not `migrate dev`) from CI/CD or a one-off job, followed by the convention check.
- `prisma migrate dev` is for a disposable local database only. Its shadow database needs the cluster roles and `app` schema to exist (run `sql/00_roles.sql` and `sql/01_database_setup.sql` first).

## Writing a safe migration

1. Hand-review the generated SQL; add RLS/trigger/partial-index SQL that Prisma cannot generate (use `prisma migrate dev --create-only`, edit, then apply).
2. Start risky files with `SET lock_timeout = '5s';` so a blocked `ALTER` fails fast instead of queueing every query behind it. Retry the deploy rather than raising the timeout.
3. **Expand → migrate → contract** for anything destructive or incompatible with the running app:
   - Expand: add nullable column / new table / new index (compatible with old and new code).
   - Migrate: deploy code that writes both, backfill in batches (separate job, not inside the migration), switch reads.
   - Contract: a later release drops the old column/table. Never in the same deploy as the code change.
4. **Large tables:** `CREATE INDEX CONCURRENTLY` in its own file (cannot run inside a transaction block; Prisma sends a multi-statement file as one unit — verify behaviour on the installed Prisma version in a scratch DB first). Constraints: `ADD CONSTRAINT ... NOT VALID` then `VALIDATE CONSTRAINT` separately. `NOT NULL` on existing columns: add a validated `CHECK (col IS NOT NULL)` first, then `SET NOT NULL`.
5. Column rename/type change = expand/contract, never `ALTER ... RENAME` against live code.
6. Backfills are idempotent, batched (e.g. 1–5k rows), tenant-context aware (RLS applies!), and throttled.
7. A migration that destroys data (`DROP`, `TRUNCATE`, lossy type change) requires a named approver and a fresh verified backup/PITR marker recorded in the PR.
8. Enum values: `ADD VALUE` is additive; the new value cannot be used in the same transaction that adds it.

## Pipeline

| Stage      | Action                                                                                                                                                                                                                             |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PR         | Migration reviewed against the checklist in 03; CI applies all migrations to an empty database (`migrate deploy`), runs `scripts/verify-conventions.sql` (must return no rows), and confirms `prisma migrate diff` shows no drift. |
| Staging    | Deploy against a production-sized restore when the migration touches large tables; record duration and lock waits.                                                                                                                 |
| Production | Backup/PITR marker noted → `prisma migrate deploy` with `DIRECT_URL` → verify → deploy application. Old app version must keep working against the new schema (expand phase).                                                       |

## Rollback procedure

Decide by failure mode, in order of preference:

1. **Migration failed part-way / blocked:** PostgreSQL DDL is transactional, but Prisma may mark the migration failed. Fix the cause, then `prisma migrate resolve --rolled-back <name>` and re-deploy (if some statements committed, e.g. concurrent index, clean them manually first and note it in the incident).
2. **Applied but the release is bad (schema is backward compatible, which expand-phase guarantees):** roll back the _application_ only. The schema stays; this is why destructive changes are separate releases.
3. **Applied and the schema itself is wrong:** forward-fix with a new migration (preferred, auditable). For risky migrations the PR includes a reviewed `rollback.sql` kept beside the migration folder (not executed by Prisma) that restores structure; it is run manually with `DIRECT_URL`, followed by `migrate resolve --rolled-back`.
4. **Data loss or corruption:** point-in-time recovery to just before the migration (08) into a _new_ instance, verify, then cut over or copy back the affected tables. Never restore over production in place without incident-commander approval.

Every production migration records: name, operator, start/end time, backup marker, and result.

## Foundation migration

`infrastructure/database/migrations/0001_foundation.sql` is intended to become the first Prisma migration (timestamp-prefixed folder, `migration.sql`). It is idempotent where cheap (`CREATE OR REPLACE FUNCTION`) but the tables are created once. Role/database bootstrap is **not** a migration: roles are cluster-global and passwords come from the secret manager (`sql/00_roles.sql`, `sql/01_database_setup.sql`).
