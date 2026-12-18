# 01 — Database conventions

Status: **Proposed — pending architecture approval.** Applies to PostgreSQL 16+ (target 17) accessed through Prisma.

## Naming

| Thing                 | Rule                                                                           | Example                                                                                            |
| --------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Tables                | `snake_case`, plural                                                           | `projects`, `task_assignments`                                                                     |
| Columns               | `snake_case`                                                                   | `created_at`, `project_id`                                                                         |
| Prisma models         | `PascalCase`, singular, `@@map` to the table, `@map` on every multi-word field | `model TaskAssignment { @@map("task_assignments") }`                                               |
| Foreign key columns   | `<singular_entity>_id`                                                         | `project_id`                                                                                       |
| Booleans              | `is_` / `has_` prefix                                                          | `is_billable`                                                                                      |
| Timestamps            | `*_at`, always `timestamptz`                                                   | `completed_at`                                                                                     |
| Constraints / indexes | explicit names via Prisma `map:`                                               | `pk_<table>`, `fk_<table>__<ref>`, `uq_<table>__<cols>`, `ix_<table>__<cols>`, `ck_<table>_<rule>` |
| Enums                 | native PG enum, `snake_case` type, `snake_case` values                         | `task_status`                                                                                      |
| Schemas               | `public` = Prisma-managed tables; `app` = helper functions only                | `app.uuid_v7()`                                                                                    |

Reserved/avoid: `user` (reserved word) as a table name — use `users`; never mixed case; never `data`, `type`, `value` as sole column names.

## Primary keys

- Every table has a single-column `id uuid` PK, default `app.uuid_v7()` (time-ordered UUIDv7). Rationale: index locality close to bigserial, no enumeration, safe to generate client-side/offline for mobile, no cross-tenant sequence contention. On PostgreSQL 18+ the native `uuidv7()` may replace the function without schema change.
- The same `id` is the public API identifier. Accepted trade-off: UUIDv7 reveals creation time to the millisecond. If a field must hide it, add a separate random public token.
- Pure join tables may use a composite PK (e.g. `(tenant_id, project_id, user_id)`), still with `tenant_id`.
- `bigint GENERATED ALWAYS AS IDENTITY` is allowed only for internal ordering (`outbox_events.seq`), never exposed.
- Sub-millisecond ordering of UUIDv7 is not guaranteed; order by `created_at`/`seq` when strict order matters.

## Foreign keys

- Always declared in the database. No "soft" references except the documented no-FK cases (outbox/audit `tenant_id`, which must outlive tenant deletion).
- Default `ON DELETE RESTRICT`. `CASCADE` only from a tenant-owned parent to a child that has no meaning without it (e.g. `task_comments → tasks`) and never as the mechanism for user-facing deletion (that is soft delete, see 07).
- `ON UPDATE` is always `NO ACTION` — ids are immutable.
- Every FK column set has a supporting index (checked by `scripts/verify-conventions.sql`).
- Tenant-owned relationships use **composite FKs** `(tenant_id, parent_id) → parent(tenant_id, id)`. Each tenant-owned table therefore also declares `UNIQUE (tenant_id, id)`. This makes cross-tenant references impossible even if application code is wrong (verified: insert under tenant B referencing tenant A's row fails the FK).

## Standard columns

Tenant-owned, mutable entity:

| Column                      | Type                                    | Notes                                                                                                                                                 |
| --------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                        | `uuid`                                  | PK                                                                                                                                                    |
| `tenant_id`                 | `uuid NOT NULL`                         | first column of every index except the PK                                                                                                             |
| `created_at`                | `timestamptz(3) NOT NULL DEFAULT now()` |                                                                                                                                                       |
| `updated_at`                | `timestamptz(3) NOT NULL DEFAULT now()` | maintained by trigger `app.set_updated_at` (Prisma `@updatedAt` is a convenience, the trigger is authoritative so raw SQL/other writers stay correct) |
| `version`                   | `integer NOT NULL DEFAULT 1`            | only on entities with concurrent edits; bumped by trigger `app.bump_version` (see 05)                                                                 |
| `created_by` / `updated_by` | `uuid` (FK to users)                    | nullable only for system actors                                                                                                                       |
| `deleted_at`, `deleted_by`  | `timestamptz`, `uuid`                   | only on soft-deletable entities (see 07)                                                                                                              |

All timestamps are `timestamptz` stored in UTC; `timestamp without time zone` is a CI failure. Application layers serialize ISO-8601 with offset. User time zones are presentation concerns.

## Types

- Money: `bigint` minor units + `currency char(3)`. Never `float`/`double`. Quantities that need fractions: `numeric(p,s)` with explicit precision.
- Text: `text` (no `varchar(n)` for length policing); length/format limits as `CHECK` constraints plus API validation. Case-insensitive identifiers (e.g. email): store a normalized lower-case column with a unique index; do not rely on `citext` until needed.
- Flexible data: `jsonb` only for genuinely schemaless payloads (event payloads, integration metadata). Anything filtered, joined or constrained is a real column.
- Enums: native PG enums for small closed sets; additive-only (`ADD VALUE`); removing/renaming a value is an expand/contract migration. Sets that tenants configure (statuses, labels) are tables, not enums.
- Lists of ids are join tables, not arrays.

## Prisma mapping rules

- One shared `PrismaClient` factory exists (see 09); feature code never constructs its own.
- `@db.Uuid`, `@db.Timestamptz(3)` on every id/timestamp field; `@default(dbgenerated("app.uuid_v7()"))` for ids.
- Prisma cannot express partial/unique-where indexes, CHECK constraints, RLS, triggers, or partitions: those are hand-written SQL in the same migration (see 04) and the SQL is the source of truth.
- Do not use `prisma db push` outside a throwaway local database; it bypasses migration history.

## Reference

`infrastructure/database/prisma/foundation.reference.prisma` shows the conventions in Prisma syntax.
