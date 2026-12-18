# Testing strategy

No test framework is installed yet. Tool choices are proposals for the application owners.

## Levels

| Level       | Scope                                                         | Tools (proposed)                                     | Runs                    | Budget |
| ----------- | ------------------------------------------------------------- | ---------------------------------------------------- | ----------------------- | ------ |
| Static      | Types, lint, format                                           | `tsc`, ESLint, Prettier                              | Every PR                | 3 min  |
| Unit        | Domain logic, policies, validators, components                | Vitest, Testing Library (Jest acceptable for NestJS) | Every PR                | 3 min  |
| Integration | API + real PostgreSQL, migrations, RLS                        | Testing framework, Supertest, PostgreSQL service     | Every PR                | 8 min  |
| Isolation   | [Tenant matrix](../security/tenant-isolation-requirements.md) | Same as integration, runtime DB role                 | Every PR                | 5 min  |
| End-to-end  | Critical journeys in a browser                                | Playwright                                           | Merge queue and nightly | 15 min |
| Performance | [Load profiles](performance-testing.md)                       | k6                                                   | Nightly and pre-release | n/a    |

## Rules

- `QA-1` A bug fix includes a test that fails without the fix.
- `QA-2` Tests are deterministic: controlled clock and randomness, no live third-party calls, no order dependence.
- `QA-3` Integration tests use real PostgreSQL, not SQLite or a mocked Prisma client, and apply migrations from empty.
- `QA-4` Test data comes from factories. No production data, no real credentials.
- `QA-5` A flaky test is fixed or quarantined with an owner within 2 business days, 14 days at most. Isolation and authorization tests are never quarantined. No blanket retries for unit or integration tests.

## Coverage (proposed)

| Area                                  | Lines | Branches |
| ------------------------------------- | ----- | -------- |
| Overall                               | 80%   | 70%      |
| Auth, authorization, tenancy, billing | 95%   | 90%      |

Coverage must not fall on changed files. It is a floor, not proof of quality.

## Unit

Cover rules, edge cases and failures: permission policy, state transitions, date and time zones, ordering, validation schemas.

## Integration

For each endpoint: success, validation failure, unauthenticated, forbidden, other tenant, conflict. Also transaction rollback, concurrent updates, idempotent retries, queue handlers, and migration from the previous release schema with seeded data.

## End-to-end

Critical journeys only: signup and verification, login with MFA, password reset, create organization and invite, role enforcement, create project and task, move and assign task, remove member, export and deletion. Include automated accessibility checks on those pages. Retain traces on failure; they may contain test credentials, so limit retention to 7 days.

## Commands each package must expose

CI calls these through Turborepo. Packages without a given level omit the script, but at least one package MUST define each.

`lint`, `typecheck`, `format:check` (root), `test:unit`, `test:integration`, `test:isolation`, `test:e2e`, `build`, `db:migrate:deploy`, `db:drift:check`.

## Ownership

Feature authors write unit and integration tests. Releases need verification by someone other than the implementer for authentication, tenancy and billing changes.
