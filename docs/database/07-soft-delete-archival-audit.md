# 07 — Soft deletion, archival and audit history

Status: **Proposed — pending architecture approval.**

## Three different things

| Concept                      | Meaning                                                        | Column                                      | Visible to users?           |
| ---------------------------- | -------------------------------------------------------------- | ------------------------------------------- | --------------------------- |
| **Archive** (business state) | "Done with it, hide from active views", reversible by the user | `archived_at timestamptz`                   | Yes, in an Archived view    |
| **Soft delete** (trash)      | "Deleted", restorable for a retention window                   | `deleted_at timestamptz`, `deleted_by uuid` | Only in Trash/admin restore |
| **Hard delete / purge**      | Row physically removed                                         | —                                           | No                          |

Do not overload one flag for several meanings.

## Soft delete rules

1. **Which tables:** user-created business entities that others reference or that users expect to restore (projects, tasks, comments, attachments metadata). Join tables, ephemeral/system tables and event tables are hard-deleted.
2. **Reads:** every query on a soft-deletable table filters `deleted_at IS NULL` by default. Implemented once, in the Prisma client extension for the model list marked soft-deletable; an explicit `{ includeDeleted: true }` option exists for Trash/restore. Raw SQL must filter manually (review item).
3. **Uniqueness:** unique indexes on soft-deletable tables are partial `WHERE deleted_at IS NULL` so a name can be reused after deletion.
4. **Cascade semantics:** soft deleting a parent is performed by the service in one transaction (stamping children with the same `deleted_at`), so restore can bring back exactly that set. DB `ON DELETE CASCADE` applies only to purge.
5. **RLS does not hide soft-deleted rows** (tenant isolation ≠ visibility), so restore and audit queries keep working.
6. **Purge:** a retention job hard-deletes rows with `deleted_at < now() - interval '30 days'` (configurable per tenant plan), in batches, per tenant, with an audit entry and attached object-storage cleanup via outbox events. Tenant offboarding and legal erasure requests bypass the window.
7. Partial index for the live set: `(tenant_id, …) WHERE deleted_at IS NULL`.

## Archival (cold data)

- Application-level `archived_at` entities stay in the primary database.
- **Time-based table data** (audit log, later activity feeds) is range-partitioned. Old partitions are detached, exported (`COPY`/`pg_dump` to encrypted object storage with a manifest + checksum), verified, then dropped. Drop/detach is the only removal path for audit rows.
- Archived exports are immutable, encrypted, and have their own retention (see below) and restore procedure (re-attach by loading into a staging table and `ATTACH PARTITION`).

## Audit history

Table `audit_log` (in the foundation migration): who (`actor_type`, `actor_id`), what (`action`, `entity_type`, `entity_id`), when (`occurred_at`), where from (`request_id`, `ip`, `user_agent`), and `changes` (jsonb diff of changed fields) + `metadata`.

- **Written in the business transaction**, same as the outbox event, so history can never disagree with data. One shared `AuditService.record(tx, …)`.
- **Append-only, enforced three ways:** runtime roles have `SELECT, INSERT` only (no UPDATE/DELETE/TRUNCATE); triggers reject UPDATE/DELETE/TRUNCATE even for the owner; partitions carry no runtime privileges so access goes through the RLS-protected parent. Verified in tests.
- **Partitioned monthly** by `occurred_at` (retrofitting partitioning later is painful). `app.ensure_audit_log_partitions(n)` creates partitions ahead; run it at every deploy and on a monthly schedule. A `DEFAULT` partition catches stragglers — rows landing there are an alert (maintenance missed).
- **Redaction:** `changes` stores field names and non-sensitive values only. Secrets, tokens, password hashes, and free-text bodies are recorded as `"[redacted]"` or omitted. The allow-list lives next to each entity's audit mapper.
- **What is audited (baseline):** authentication events, membership/role/permission changes, tenant and billing settings, create/update/delete/restore/archive of business entities, data export, support impersonation, API key lifecycle. Reads are not audited by default.
- **Retention (proposed, needs legal/business sign-off):** 13 months online, then exported archive up to 7 years, shorter where the customer's plan/contract says so.
- **Erasure vs. audit:** personal data inside audit rows conflicts with erasure requests. Design decision: audit stores `actor_id` (a pseudonymous id) rather than names/emails, so erasing the user record de-identifies history without mutating it. Open item for counsel review.

## Activity feed ≠ audit

User-facing "activity" timelines are product features built from outbox events/read models; they may be rewritten or trimmed. The audit log is a compliance record and is not.
