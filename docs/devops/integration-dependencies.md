# Integration dependencies and risks

Repository state at integration review (2026-12-17): one base commit, `master` and foundation branches, no remote. The core foundation is staged on `foundation/core-setup`; integration remains uncommitted.

## Concurrent work

The integrated workspace has `apps/web`, a NestJS health-only API at `apps/api`, shared packages, and PostgreSQL reference infrastructure. The requirements use the SQL's `tenant_id`, `app.tenant_id` setting and `trueteams_*` roles. Database integration is not connected to the API yet.

Found by reading those files (not executed):

- The original `ALTER DEFAULT PRIVILEGES` revoke ran in the `postgres` database. The integrated copy moves it into `01_database_setup.sql`, executed against the application database. Validate the resulting privilege state in an isolated PostgreSQL instance before relying on it.
- `audit_log` is append-only and keeps rows after a tenant is deleted. Product and legal need a retention and erasure rule (`PR-2`).

## Needed from other owners

| Owner                 | Needed                                                                                                      |
| --------------------- | ----------------------------------------------------------------------------------------------------------- |
| Repository / monorepo | Node version file, `.dockerignore`, remote/default branch decision, and GitHub protections                  |
| Web                   | Typed mock/API provider seam, CSP and headers, test scripts, health route                                   |
| API                   | Business modules, guards, validation, logging, rate limits, test scripts                                    |
| Database              | Prisma schema meeting `TI-*`, the `trueteams_*` roles, RLS migrations, `db:migrate:deploy`, `db:drift:check` |
| Authentication        | Provider or library decision, session design, role approval                                                 |
| Platform              | Dockerfiles, hosting, secret manager, backup configuration                                                  |
| Product / legal       | Approve roles, SLOs, RPO/RTO, retention, licence policy                                                     |

## Baseline of the original starter (historical, before restructure)

| Check               | Result                                                                                                                                                     |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm audit`         | 0 vulnerabilities in the original npm lockfile                                                                                                             |
| `npm run typecheck` | Pass on the original starter                                                                                                                               |
| `npm run lint`      | Pass, 1 warning on the original starter                                                                                                                    |
| Prettier check      | 4 files reported; only `app/layout.tsx` differs in the committed content. The others are CRLF checkouts, so add `.gitattributes` with `* text=auto eol=lf` |

## Risks

| Risk                                                                                    | Impact                                | Action                                                                           |
| --------------------------------------------------------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------- |
| CI prerequisites and test/database tasks are incomplete                                 | Templates cannot run successfully yet | Implement missing tasks before activation                                        |
| No remote or branch protection                                                          | No gate is enforced                   | Create remote, apply rulesets                                                    |
| GitHub plan may lack code security, rulesets or environment reviewers for private repos | Weaker gates                          | Confirm plan; see [scanning](../security/dependency-vulnerability-management.md) |
| Single maintainer                                                                       | No independent review                 | Add a reviewer or record exception                                               |
| RLS with Prisma and pooling is easy to get wrong                                        | Cross-tenant exposure                 | Prototype and pass `TIT-6` to `TIT-8` before feature work                        |
| ESLint 9 reports an upstream support warning with current Next plugin                   | Future compatibility risk             | Recheck supported ESLint range on dependency upgrade                             |
| No security owner or on-call                                                            | Response targets not achievable       | Assign before launch                                                             |
