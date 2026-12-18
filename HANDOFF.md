# Worklane Handoff

## Current state

- Current category: 01 — Existing Foundation Audit, Integration & Completion.
- Active development checkout after integration — `Documents/Projects/Worklane` on `master`. Source branch — `foundation/core-setup`.
- Last completed checkpoint: integrated all three foundation work sets, corrected target-database default function privileges, and added centralized project documentation.
- Current implementation: web and API skeletons, shared packages, PostgreSQL reference assets, security/quality docs and inactive CI templates.
- The owner authorized a local foundation commit and fast-forward into master. Preserve the separate agent worktrees. No push authorized.

## Files and areas

Core paths are under root tooling, `apps/web/`, `apps/api/`, and `packages/`. Integration adds `docs/database/`, `docs/security/`, `docs/testing/`, `docs/devops/`, `infrastructure/database/`, and `infrastructure/ci-templates/`, plus centralized project documents.

## Commands and validation

Passed on the integrated worktree: `pnpm install --frozen-lockfile`; `pnpm format:check`; forced `pnpm lint --force`; forced `pnpm typecheck --force --concurrency=1`; forced `pnpm build --force --concurrency=1`; `pnpm list -r --depth -1`; web `GET /` returned HTTP 200; API `GET /health` returned `{"status":"ok"}`. Docker is unavailable and PGlite is not installed, so SQL bootstrap was not run. No browser automation was run.

## Known issues and pending decisions

- The default function privilege revoke now runs in the application database setup script; verify resulting privileges against isolated PostgreSQL before relying on it.
- Prisma schema is reference-only; app integration and migration ownership are pending.
- Audit retention/erasure, tenant terminology, roles, RPO/RTO and coverage thresholds need product/security approval.
- CI templates are inactive and depend on missing scripts, variables, image digest, Dockerfiles and repository protections.
- Root repository has no remote or `main` branch. ESLint 9 has an upstream support warning with current Next plugin.

## Exact next task

Review Category 01 in the original checkout for QA. Run the PostgreSQL bootstrap and SQL convention checks in an isolated PostgreSQL environment when available. Do not start Category 02, and do not commit, merge, or push without explicit authorization.

## Instructions for next agent

Read `AGENTS.md`, this handoff, `TASK_TRACKER.md`, and the targeted integration docs. Inspect Git status before edits. Preserve uncommitted staged work. Report passed, failed, not run, blocked, and deferred checks separately.
