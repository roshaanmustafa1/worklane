# Integration dependencies and risks

State on 2026-12-16 when this work started: one commit, branch `master`, no remote; Next.js 16.4.6 starter using npm.

## Concurrent work

During this work, other agents staged a move of the web app to `apps/web`, added empty `apps/api` and `packages/*` folders, and added `infrastructure/database/` (roles, setup, foundation migration, convention check). None of it was committed. The requirements and CI templates here follow its `tenant_id` column, `app.tenant_id` setting and `worklane_*` roles. Re-check once it lands.

Found by reading those files (not executed):

- `init/00-bootstrap.sh` runs `00_roles.sql` against the `postgres` database. `ALTER DEFAULT PRIVILEGES` applies per database, so the revoke of `EXECUTE` from `PUBLIC` does not reach the application database. Database owner to move it into `01_database_setup.sql`.
- `audit_log` is append-only and keeps rows after a tenant is deleted. Product and legal need a retention and erasure rule (`PR-2`).

## Needed from other owners

| Owner                 | Needed                                                                                                                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Repository / monorepo | pnpm workspace, Turborepo, `packageManager` field, `pnpm-lock.yaml` (remove `package-lock.json`), Node version file and `engines`, root `format:check`, `.gitignore` exception `!.env.example`, `.dockerignore`, rename to `main`, GitHub remote |
| Web                   | Data access layer, CSP and headers, test scripts, health route                                                                                                                                                                                   |
| API                   | NestJS service, guards, validation, logging, rate limits, test scripts                                                                                                                                                                           |
| Database              | Prisma schema meeting `TI-*`, the `worklane_*` roles, RLS migrations, `db:migrate:deploy`, `db:drift:check`                                                                                                                                      |
| Authentication        | Provider or library decision, session design, role approval                                                                                                                                                                                      |
| Platform              | Dockerfiles, hosting, secret manager, backup configuration                                                                                                                                                                                       |
| Product / legal       | Approve roles, SLOs, RPO/RTO, retention, licence policy                                                                                                                                                                                          |

## Baseline of the starter code, before the restructure (Windows working tree)

| Check               | Result                                                                                                                                                     |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm audit`         | 0 vulnerabilities                                                                                                                                          |
| `npm run typecheck` | Pass                                                                                                                                                       |
| `npm run lint`      | Pass, 1 warning (unused `Geist` import in `app/layout.tsx`)                                                                                                |
| Prettier check      | 4 files reported; only `app/layout.tsx` differs in the committed content. The others are CRLF checkouts, so add `.gitattributes` with `* text=auto eol=lf` |

## Risks

| Risk                                                                                    | Impact                                | Action                                                                                |
| --------------------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------- |
| Target stack not scaffolded                                                             | Templates cannot run successfully yet | Activate after monorepo setup                                                         |
| No remote or branch protection                                                          | No gate is enforced                   | Create remote, apply rulesets                                                         |
| GitHub plan may lack code security, rulesets or environment reviewers for private repos | Weaker gates                          | Confirm plan; see [scanning](../security/dependency-vulnerability-management.md)      |
| Single maintainer                                                                       | No independent review                 | Add a reviewer or record exception                                                    |
| RLS with Prisma and pooling is easy to get wrong                                        | Cross-tenant exposure                 | Prototype and pass `TIT-6` to `TIT-8` before feature work                             |
| `shadcn` CLI listed as a runtime dependency                                             | Larger production dependency surface  | Owner to check whether it can be a dev dependency (`app/globals.css` imports its CSS) |
| `cn` dependency requires Node 22+; no `engines` declared                                | Build failures on older Node          | Declare Node version                                                                  |
| No security owner or on-call                                                            | Response targets not achievable       | Assign before launch                                                                  |
