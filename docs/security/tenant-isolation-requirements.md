# Tenant isolation requirements

A tenant is an **organization**. Cross-tenant access to data is the highest-severity defect class (SEV-1). None of these requirements may be excepted.

## Model

Shared database, shared schema, `tenant_id` on every tenant-owned row, with two independent layers: application scoping **and** PostgreSQL row-level security (RLS). If the architecture owner chooses another model, this document must be revised first.

## Design requirements

- `TI-1` Every tenant-owned table has `tenant_id NOT NULL`, including child tables. A table without it needs an entry on a reviewed global-table allow-list.
- `TI-2` Tenant context comes from the authenticated session and a verified membership. A client-supplied organization ID is only a selector and is checked against membership on every request.
- `TI-3` RLS is enabled **and forced** (`FORCE ROW LEVEL SECURITY`) on every tenant table, with both `USING` and `WITH CHECK`.
- `TI-4` The runtime database role has no `SUPERUSER`, no `BYPASSRLS`, and owns no tables.
- `TI-5` Tenant context is set per transaction (`set_config('app.tenant_id', $1, true)`), never per connection, so pooled connections cannot carry it over. Missing context returns zero rows and rejects writes.
- `TI-6` Prisma access goes through one tenant-scoped client or repository that opens the transaction and sets context. Direct use of the unscoped client is blocked by lint rule or module boundary.
- `TI-7` Relations between tenant rows use composite foreign keys that include `tenant_id`. Foreign key and unique checks bypass RLS, so unique constraints are also scoped per tenant.
- `TI-8` Caches, queues, search indexes, object storage keys, realtime channels, exports and scheduled jobs carry the organization ID and re-check it on consumption.
- `TI-9` Cross-tenant operations (support, billing, analytics) use a separate role and code path, with authorization, reason and an audit record. A system process such as the outbox relay may instead use an explicit, table-specific policy on its own role (never `BYPASSRLS`).
- `TI-10` A resource belonging to another tenant returns `404`, not `403`, so its existence is not disclosed.

## Mandatory tests

Run against a real PostgreSQL instance **using the runtime role**, never a superuser. Seed two organizations (A, B) with equivalent data, plus one user who belongs to both.

| ID       | Test                                                                        | Expected                                  |
| -------- | --------------------------------------------------------------------------- | ----------------------------------------- |
| `TIT-1`  | A reads, updates, deletes each B resource by ID                             | `404`, B unchanged                        |
| `TIT-2`  | A lists, searches, filters, sorts, paginates, aggregates                    | Only A rows and A counts                  |
| `TIT-3`  | A creates or moves a record referencing a B parent, assignee, label or file | Rejected                                  |
| `TIT-4`  | Body, query, header or path supplies B's organization ID                    | Rejected                                  |
| `TIT-5`  | Nested includes and bulk endpoints mixing A and B IDs                       | Entire request rejected, no partial write |
| `TIT-6`  | Direct SQL as runtime role with no tenant context                           | Zero rows; writes fail                    |
| `TIT-7`  | Context A, then reuse the pooled connection for B and for no context        | No carry-over                             |
| `TIT-8`  | Concurrent interleaved A and B requests                                     | No mixing                                 |
| `TIT-9`  | Background jobs, webhooks, exports, emails, realtime subscriptions          | Scoped to originating tenant              |
| `TIT-10` | Signed file URL and cache entry created for A, requested by B               | Not obtainable                            |
| `TIT-11` | User removed from A with a live session or queued job                       | Access to A ends immediately              |
| `TIT-12` | Dual member switches organization                                           | Only the selected organization's data     |

## Coverage gates

- `TIG-1` A schema test enumerates all tables and fails if a table not on the allow-list lacks `tenant_id`, enabled and forced RLS, or a policy.
- `TIG-2` A route test enumerates API routes and fails if a tenant route has no registered isolation test.
- `TIG-3` A test asserts the runtime role's attributes (`TI-4`).
- `TIG-4` The isolation suite is a required check on every PR. Skipped or quarantined isolation tests fail the build.
