# CI templates (inactive)

GitHub only runs workflows from `.github/`, so nothing here executes. Activation needs the repository owner's authorization.

| Template                   | Destination          |
| -------------------------- | -------------------- |
| `ci.yml`, `security.yml`   | `.github/workflows/` |
| `dependabot.yml`           | `.github/`           |
| `pull_request_template.md` | `.github/`           |
| `CODEOWNERS.example`       | `.github/CODEOWNERS` |

## Prerequisites

- pnpm workspace with `pnpm-lock.yaml`, `turbo.json` and `packageManager` in `package.json`
- Root `format:check` script
- Turborepo tasks: `lint`, `typecheck`, `test:unit`, `test:integration`, `test:isolation`, `test:e2e`, `build`, `db:migrate:deploy`, `db:drift:check`
- `turbo.json` passes `DATABASE_URL`, `DIRECT_URL` and `WORKER_DATABASE_URL` through to the database tasks
- The `infrastructure/database/` SQL committed at the paths `ci.yml` uses, with its migration installed in the Prisma migrations folder
- Repository variable `GITLEAKS_SHA256`
- Default branch `main`

**The current repository meets none of these, so the workflows would fail if copied today.**

## Activation

1. Meet the prerequisites and run the same commands locally.
2. Re-check each pinned action SHA against its release and pin the `postgres` image by digest.
3. Confirm the GitHub plan supports CodeQL and dependency review; otherwise replace those jobs.
4. Copy files in a reviewed PR.
5. After a green run, require `quality-gate` and `security-gate` in a ruleset for `main`.

No deployment workflow is included. See [CI/CD gates](../../docs/devops/ci-cd-quality-gates.md).
