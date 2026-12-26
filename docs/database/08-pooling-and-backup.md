# 08 — Connection pooling and backup

Status: **Proposed — pending architecture approval.** Numeric targets are proposals to be confirmed with the business and hosting choice.

## Topology

```
NestJS API replicas ──► PgBouncer (transaction mode) ──► PostgreSQL primary   (role trueteams_app,    DATABASE_URL)
NestJS worker       ──► PgBouncer or direct            ──► PostgreSQL primary   (role trueteams_worker, WORKER_DATABASE_URL)
CI/CD migrate job   ───────────────────────────────────► PostgreSQL primary   (role trueteams_owner,  DIRECT_URL, never pooled)
Reporting (later)   ──► read replica                                          (role trueteams_readonly)
```

Managed PostgreSQL is recommended (automated PITR, patching, failover). Provider/hosting is **not yet decided** (open issue); the design is provider-neutral. If the provider offers a built-in pooler in transaction mode, use it instead of running PgBouncer (`infrastructure/database/pgbouncer/pgbouncer.ini` is the reference settings).

## Pooling rules

- **Transaction pooling** for API traffic. This is safe because tenant context uses `set_config(..., true)` inside the transaction. Forbidden through the pool: session-level `SET`, session advisory locks, `LISTEN/NOTIFY`, `WITH HOLD` cursors, long-lived prepared-statement assumptions. Direct (unpooled) connections are for migrations and, optionally, LISTEN.
- **Prisma specifics:** when connecting through PgBouncer the Prisma connection string needs the pooler-compatibility option for the installed Prisma version (`pgbouncer=true` on classic engines; driver-adapter setups differ) — verify against the installed major version (open dependency, see README). Migrations use `DIRECT_URL`.
- **Sizing:** total server connections = `Σ(replicas × pool_size)` must stay below `max_connections − 20` (admin/replication/monitoring reserve). Rule of thumb for the database side: `default_pool_size ≈ (cores × 2) + effective_spindles` ≈ 20–40 per user for a mid-size primary; client-side Prisma pool per replica starts at 5–10. Raise only with measured queueing (`cl_waiting`, `query_wait_timeout` hits), not by default.
- **Timeouts:** configured per role in `00_roles.sql` (`statement_timeout`, `lock_timeout`, `idle_in_transaction_session_timeout`); the pooler also bounds client wait (`query_wait_timeout`). Application transaction timeouts sit below them (05).
- **Serverless/edge runtimes** (if any component ever runs there) must connect through the pooler — never directly — and cap per-instance pool size at 1–2.
- TLS required in every non-local environment (`sslmode=verify-full`); `password_encryption = scram-sha-256`; databases are not publicly reachable (private network/allow-list only).
- Observability: `pg_stat_statements`, slow-query log (≥ 250 ms), `log_lock_waits`, pooler stats, connection count, replication lag, bloat, oldest outbox age.

## Backup requirements

| Item                 | Requirement (proposed)                                                                                                                                                                                         |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Method               | Continuous WAL archiving + base backups = **point-in-time recovery (PITR)**. Provider-managed or pgBackRest/WAL-G.                                                                                             |
| RPO                  | ≤ 5 minutes (production)                                                                                                                                                                                       |
| RTO                  | ≤ 1 hour to a usable primary (production)                                                                                                                                                                      |
| Retention            | PITR window 14 days minimum (30 recommended); daily base backups kept 35 days; monthly kept 12 months                                                                                                          |
| Location             | Separate account/region from the primary; encrypted at rest with a key not stored beside the backups; immutability/object-lock where available                                                                 |
| Logical dumps        | Weekly `pg_dump -Fc` (`scripts/backup-logical.sh`) as a schema/migration-rehearsal safety net — **not** the recovery strategy                                                                                  |
| Restore testing      | Automated or scheduled restore drill **at least quarterly**: restore to a new instance, run `scripts/restore-verify.sh` (conventions check), compare row counts of key tables, measure real RTO; record result |
| Pre-migration        | Record a PITR timestamp (or on-demand snapshot) before any destructive production migration                                                                                                                    |
| Access               | Backup storage write-only from the database, read by a dedicated restore role; no developer standing access                                                                                                    |
| Non-production       | Staging/dev data is synthetic or irreversibly anonymized; production backups are never restored to a lower environment without masking                                                                         |
| Tenant-level restore | Not provided by the platform; a single-tenant recovery is a manual procedure (restore PITR copy → export that tenant under its context → import). Document before offering as a product promise                |

High availability: primary + synchronous or near-synchronous standby in a second zone with automatic failover (provider feature); the application must tolerate reconnects (retry policy in 05).

Disaster recovery: cross-region replica or cross-region backup copy; DR test annually.

## Local restore drill, 2026-12-19

Run inside the local Docker PostgreSQL 17 container. `backup-logical.sh` as superuser, then `restore-verify.sh` into `trueteams_restore_drill`: conventions clean, row counts equal for every `public` table, table owners, row-level security and effective grants equal, restore time 3 s on a very small database.

- `trueteams_owner` cannot take the dump: tables force row-level security and `pg_dump` stops at the first tenant table. The backup role needs `BYPASSRLS` or superuser; keep it separate from application roles.
- A dump holds no roles or database-level grants: run `sql/00_roles.sql` before a restore and `sql/01_database_setup.sql` before serving traffic.
- Not covered: PITR, encryption, off-host copy, production-sized recovery time. The RPO/RTO targets above remain unproven.
