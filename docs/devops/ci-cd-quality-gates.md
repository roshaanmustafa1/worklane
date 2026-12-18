# CI/CD quality gates

Templates live in [`infrastructure/ci-templates/`](../../infrastructure/ci-templates/README.md). They are inactive.

## Pull request gates (all required)

| Gate                         | Fails when                                                                          |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| Install                      | Lockfile out of date                                                                |
| Format, lint, typecheck      | Any error                                                                           |
| Unit, integration, isolation | Any failure or missing task                                                         |
| Coverage                     | Below [thresholds](../testing/testing-strategy.md) (enforced by test runner config) |
| Migrations                   | Do not apply from empty, or schema drift                                            |
| Build                        | Failure                                                                             |
| Secret scan                  | Any finding                                                                         |
| Dependency review and audit  | New or existing High or Critical                                                    |
| SAST                         | New High or Critical                                                                |
| Image scan                   | Fixable High or Critical                                                            |
| Review                       | Missing approval or unresolved threads                                              |

Require the two aggregate checks `quality-gate` and `security-gate`, plus code scanning results as a ruleset rule. Do not add path filters to required workflows: a skipped required check leaves PRs stuck.

## Merge queue and nightly

End-to-end tests run on `merge_group` and nightly. Without a merge queue (plan dependent), run them on every PR.

## Release and deployment (not yet templated)

No deployment workflow is provided, because no target or authorization exists. When one is written:

1. Build images once per commit, tag by SHA, scan, generate SBOM, sign or attest.
2. Deploy the same digest to staging, then production. `NEXT_PUBLIC_*` values are frozen at build time, so either keep them environment-neutral or build per environment and record it.
3. Run migrations as a separate job with the migration role, before the new code, backward compatible.
4. Smoke test; roll back automatically on failed health checks or error-rate alerts.
5. Production requires a protected GitHub environment with manual approval by someone other than the author, deploys from `main` only, no concurrent runs.

## Pipeline security

Default `contents: read`; actions pinned by SHA; no persisted checkout credentials; no untrusted expression interpolation inside `run:`; OIDC for cloud access; no self-hosted runners for untrusted PRs.

## Targets

PR feedback under 15 minutes. A broken `main` is fixed or reverted before other merges.
