# Worklane Handoff

## Frontend design first (18 December 2026)

- Owner direction: finish the frontend design now; connect it to the API later.
- Added design-only screens: /sign-in, /sign-up, /forgot-password, /reset-password, /accept-invitation (apps/web/features/auth, app/(auth)) and a 404 page. They store and send nothing and say so.
- Passed: typecheck, lint, build and HTTP status checks. No browser or visual QA. Nothing committed.

## Category 10-A to 10-E backend ready for review (18 December 2026)

- Better Auth 1.7.30 (owner choice) handles users, sessions, organizations as workspaces, roles (owner, admin, member, viewer) and invitations at /api/auth. Nodemailer sends through SMTP (24hostio) from apps/api/.env.
- /api/v1/workspaces/:workspaceId serves projects and tasks. Contracts: packages/api-contracts/src/work.ts.
- Storage is in memory, so data is lost on restart and production start is refused until Category 11.
- The web app still uses its browser demo provider. It has no sign-in, /accept-invitation or /reset-password pages yet.
- Added to apps/api: better-auth, nodemailer, zod, @types/nodemailer.
- Passed: build, lint, typecheck and a throwaway in-memory API smoke test. Real SMTP delivery not tested. Nothing committed.
- Next: 10-F notification events, 10-G documents/time/issues/reports, 10-H jobs, 10-I hardening and tests.

## Category 08 complete for review (18 December 2026)

- 08-A to 08-J are implemented with browser-local demo data. None has had browser QA.
- Code: apps/web/features/views, features/workspaces/preferences.tsx, features/dashboard/{modules,notifications,dates}.ts and data/{modules,module-storage}.ts.
- Invitations send no email and grant no access; roles are display only.
- Passed: pnpm lint, typecheck, build and a throwaway Node smoke test. No dependencies added, nothing committed.
- Next: Category 10, starting with 10-A API contracts. Decide the authentication approach before 10-B. Run QA after 10.

## Category 08 progress (18 December 2026)

- 08-A list/table, 08-B calendar and 08-C timeline are ready for review. 08-D to 08-J are not started.
- Code: apps/web/features/views and features/dashboard/dates.ts. Tasks gained a start date; the provider gained schedule and bulk changes.
- Passed: pnpm lint, typecheck, build and a throwaway Node smoke test. Browser checks not run.
- Next: 08-D team and invitations UI.

## Owner decisions (18 December 2026)

- Develop through Category 10, then run QA.
- The Category 08 to 15 scope arrived and is recorded in docs/ROADMAP_SCOPE.md.
- The owner is installing Docker for the PostgreSQL work.
- Necessary packages may be added with pnpm; record each one here.
- No commits for now.

## Category 07-A, workspace and project management (18 December 2026)

- Ready for review. Independent retest of Categories 02-06 passed (docs/QA_RETEST_CAT02-06.md). Branch master; nothing committed or pushed.
- Added Projects and Settings views: project create, edit, archive, restore and delete (empty projects only); workspace create, rename and delete (user-created only).
- Scope was derived from the tracker title; no written specification exists. Members and invitations are not included.
- Code: apps/web/features/projects, features/workspaces, features/dashboard/data/{projects,workspaces}.ts. The provider gained listWorkspaces, createWorkspace, renameWorkspace and deleteWorkspace.
- Passed: pnpm lint, typecheck, build, and a throwaway Node smoke test of the provider. Browser checks not run.
- Also fixed retest item RT-02 (the error page resets only the current workspace).
- Next: owner review and browser QA of Category 07; open retest items RT-01 and RT-03 to RT-07.

## QA fix round, Categories 02-06 (18 December 2026, Claude Code)

- Implementation moved from Codex to Claude Code. Source report: docs/QA_REPORT_CAT02-06.md. Branch master; nothing committed or pushed.
- Fixed: QA-01 to 07, 09, 11 to 15 and 17, plus parts of QA-08, 10, 16 and 18. Open items are in TECHNICAL_DEBT.md.
- New files: apps/web/app/error.tsx, features/dashboard/routing.ts, features/dashboard/data/errors.ts and storage.ts.
- Passed: pnpm lint (5/5), pnpm typecheck (8/8), pnpm build (5/5), pnpm format:check. A throwaway Node smoke test of saved-data recovery, validation and panel history passed (not committed; the repo has no test runner).
- Not run: browser checks (not authorized for this round) and screen-reader checks. The sections below are earlier history.
- Next: independent QA retest of E4, E6, E8, F2 to F5, F10, drag handle and Back/refresh with dialogs open.

## Current state

- Current category — 06-A, task detail and collaboration UI. Ready for review; checks not run.
- Active development checkout after integration — `Documents/Projects/Worklane` on `master`. Source branch — `foundation/core-setup`.
- Last checkpoint — task detail opens from existing board/dashboard task links. Categories 02–06 remain local and uncommitted on master.
- Web theme, primitives and previews are in place. The API remains health-only.
- The owner authorized a local foundation commit and fast-forward into master. Preserve the separate agent worktrees. No push authorized.

## Category 06 files and checks

Task detail components and collaboration mutations live in `apps/web/features/tasks`. Properties, description, checklist, comments and task activity share the existing workspace provider. Added a reusable textarea and optional dialog width styling. Panels lazy-load task details and resolve the current task by ID so saved edits stay visible. Existing saved tasks receive empty collaboration fields; board edits preserve those fields.

Read the installed Next.js lazy-loading guide before implementing. Used source inspection and pnpm Prettier formatting only. No lint, typecheck, build, automated tests or browser checks run, per owner instructions. No dependencies added, branch changes, commits or pushes. Existing modified/untracked Category 02–05 files were preserved and extended where needed.

## Category 05 files and checks

Board code lives in `apps/web/features/kanban`. Workspace navigation and the shared demo task provider are under `apps/web/features/dashboard`. Light sidebar colors come from `apps/web/app/globals.css`. Added `@dnd-kit/core@6.3.1` through pnpm and formatted changed files with Prettier. No Category 05 checks run. Browser testing is explicitly excluded.

## Category 02–04 files and checks

The route and theme live in `apps/web/app`. See `components/ui` for reusable controls, `components/theme-switcher.tsx` for the theme selector and `components/design-system` for examples. See `DESIGN_SYSTEM.md` for the usage rules. Inspected Git status, framework guides and local Base UI types. Used pnpm exec prettier --write for formatting. Dashboard components, typed state, demo fixtures and persistence live in `apps/web/features/dashboard`. The Next development indicator is hidden to avoid overlapping navigation.

Passed on the combined implementation — `pnpm lint --force` (5/5), `pnpm typecheck --force --concurrency=1` (8/8), `pnpm build --force --concurrency=1` (5/5).

Browser checks covered light and dark samples, theme persistence, input states, dropdowns, toasts, dialogs, tooltips, loading, swatch copy, mobile navigation, project views, search, workspace switching, task creation and completion, progress, and saved widget settings. Fixed menu dismissal and sidebar highlighting. The owner stopped browser testing before the final URL refresh and Back checks. Do not perform browser testing without a fresh explicit request.

## Category 01 history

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

- Review Category 06 task details and authorize checks when ready. Cover older saved data, failed writes, properties/completion synchronization, checklist actions and comments. Category 05 checks remain pending. Do not run browser checks without a new explicit request. Category 07 has not started.

## Instructions for next agent

Read `AGENTS.md`, this handoff, `TASK_TRACKER.md`, and the targeted integration docs. Inspect Git status before edits. Preserve uncommitted staged work. Report passed, failed, not run, blocked, and deferred checks separately.
