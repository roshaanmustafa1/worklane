# Git, pull request and code review standards

## Branching

Trunk-based with short-lived branches. `main` is always releasable.

The repository has no `main` branch and no remote; its base branch is `master`. Renaming it to `main` is a one-time step for the repository owner; the CI templates trigger on `main`.

| Prefix            | Use                               |
| ----------------- | --------------------------------- |
| `feature/`        | New behaviour                     |
| `fix/`            | Defects                           |
| `foundation/`     | Initial platform setup            |
| `chore/`, `docs/` | Maintenance                       |
| `hotfix/`         | Urgent production fix, same gates |

Releases are tags `vMAJOR.MINOR.PATCH` on `main`.

## Commits

Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `ci:`). Prefer signed commits. No secrets, generated output or unrelated changes.

## Protect `main`

Require PR, `quality-gate` and `security-gate`, one approval (two for authentication, authorization, tenancy, billing, migrations or CI), code owner review, resolved threads, dismissal of stale approvals, linear history. Block force push and deletion. Apply to administrators.

Some protections on private repositories need a paid GitHub plan. A sole maintainer cannot approve their own PR: either add a second reviewer or record a time-boxed exception covering approvals only, keeping every automated gate.

## Pull requests

- One purpose, ideally under 400 changed lines; squash merge.
- Use the [template](../../infrastructure/ci-templates/pull_request_template.md).
- Author self-reviews before requesting review.
- Parallel work: agents and developers use separate branches or worktrees and declare file ownership to avoid overwrites.

## Review

First response within 1 business day. Check, in order:

1. Tenant scoping and authorization.
2. Input validation, output exposure, secrets, logging.
3. Correctness, failure handling, concurrency.
4. Migration safety and rollback.
5. Tests that would catch a regression.
6. Maintainability.

Label comments `blocking:`, `suggestion:` or `question:`. AI-generated code meets the same bar, and an AI review does not replace a required human approval.
