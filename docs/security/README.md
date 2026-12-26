# TrueTeams security standards

Status: **proposed baseline** (Category 01-C). Nothing here is enforced until the controls are implemented and the CI templates are activated.

## Current repository state

The repository now contains a pnpm/Turborepo workspace with Next.js in `apps/web`, a NestJS foundation in `apps/api`, shared TypeScript packages, and PostgreSQL reference assets. Security controls below remain proposed unless code, tests, and active CI enforce them. Prisma is not installed, and the CI templates remain inactive. See [integration dependencies](../devops/integration-dependencies.md).

## Documents

| Document                                                            | Covers                                       |
| ------------------------------------------------------------------- | -------------------------------------------- |
| [Secure development standards](secure-development-standards.md)     | Coding rules for web, API and data layers    |
| [Tenant isolation](tenant-isolation-requirements.md)                | Isolation design and mandatory tests         |
| [Authentication and authorization](authn-authz-requirements.md)     | Identity, sessions, roles, tokens            |
| [Secrets and environments](secrets-and-environments.md)             | Environment tiers, secret handling, rotation |
| [Vulnerability management](dependency-vulnerability-management.md)  | Scanning, remediation times, supply chain    |
| [Incident response](incident-response.md)                           | Severity, roles, process, notification       |
| [Testing](../testing/testing-strategy.md)                           | Unit, integration, end-to-end                |
| [Performance testing](../testing/performance-testing.md)            | Load profiles and budgets                    |
| [CI/CD gates](../devops/ci-cd-quality-gates.md)                     | Required checks and release flow             |
| [Logging and monitoring](../devops/logging-and-monitoring.md)       | Log schema, metrics, alerts                  |
| [Backup and DR](../devops/backup-and-disaster-recovery.md)          | Recovery objectives and drills               |
| [Git and code review](../devops/git-workflow-and-code-review.md)    | Branching, PRs, review                       |
| [Production readiness](../devops/production-readiness-checklist.md) | Go-live checklist                            |

## Conventions

- **MUST** blocks merge or release. **SHOULD** may be skipped with a written reason in the pull request.
- Requirement IDs (for example `TI-4`) are stable. Reference them in tests, PRs and exceptions.
- Numeric targets marked _proposed_ need product-owner approval before they become commitments to customers.

## Exceptions

An exception to a MUST needs: requirement ID, reason, compensating control, named owner, expiry date (90 days at most). Record it in `docs/security/exceptions.md` (created on first use). Expired exceptions block release. `TI-*` isolation requirements cannot be excepted.

## Ownership

Security owner: **unassigned**. Assign a named person before the first external customer.
