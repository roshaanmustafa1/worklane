# Worklane Handoff

## Task delete (26 December 2026, Claude Code)

- DELETE /api/v1/workspaces/:id/tasks/:taskId, owners and admins only. UI: card menu and task details, with a confirm prompt.
- Passed: typecheck, lint, build, API tests in memory (11 pass, 1 skipped). New test: apps/api/test/delete.test.mjs.
- Not passed on PostgreSQL: the local worklane_test database lacks the three latest migrations (project_lists, list_owners, activity_history). Not run: browser checks.
- Format check still fails only on docs/CLAUDE_EMAIL_NOTIFICATIONS_V1.md (not touched). Uncommitted. Backup: ../Worklane-backups/pre-task-delete-2026-12-26.tar.gz.

## Multi-language web (25 December 2026, Claude Code)

- react-i18next in apps/web: English text is the key; translations in lib/i18n/messages.ts and plurals.ts. Switcher on the auth pages, app header and Settings.
- Passed: typecheck, lint, web build, Prettier on apps/web, placeholder check on all entries. Not run: browser or visual checks (Arabic layout unverified), API tests (API unchanged by this task).
- Uncommitted. Backup taken before editing: ../Worklane-backups/pre-i18n-2026-12-25.tar.gz.
- Translations are machine-written; have native speakers review them.

## Staging preparation (22 December 2026, Claude Code)

- Category 09 fixes passed Muse's retest and are committed and pushed (b8b614c).
- Owner chose Vercel (web) + Render (API) + Neon (database). See docs/STAGING_PLAN.md.
- Added: `API_PROXY_URL` rewrite in apps/web/next.config.ts (also in turbo.json and apps/web/.env.example) and render.yaml. Nothing deployed or bought.
- Passed: build, lint, typecheck, format check, and a non-browser proxy check in memory mode. Not tested: Vercel, Render, Neon roles/migrations, client IP behind two proxies.
- SMTP mailbox test: the owner received the test email in the inbox.
- Next: owner accounts, then Neon setup.

## Category 09 QA fixes, ready for retest (22 December 2026, Claude Code)

- Source: docs/QA_REPORT_CAT09.md (Muse). Verdict there: ready for a partner demo with constraints.
- Fixed: C9-01 (Viewer can be invited), C9-03 (expired invitations show as expired), C9-05 to C9-10.
- C9-04 partly: viewers no longer see add-task, message composer, new/edit/delete document and QA actions; only owners and admins see project actions and the invite form. Still shown to viewers: card edit and drag, task detail editing, bulk table actions and timer controls. The server refuses these.
- Open: C9-02 (no project membership) needs an owner product decision.
- Passed: typecheck, lint, build, format check, API tests 10 pass + 1 skipped (memory). Not run: PostgreSQL tests, browser checks. Re-inviting an expired email is unverified. Uncommitted, on main.

## Team chat and direct messages (19 December 2026, Claude Code)

- Project menu > "Team chat" opens that project's channel (visible to the whole workspace; migration 20261219000100). Member rows have a chat button.
- Messages screen: chat list with last message (GET .../messages/recent), plus button for members and team chats (whole team and one per project).
- One "Messages" icon in the rail; inside it, "Team chat" (everyone in the workspace) sits above the private one-to-one chats. UI in apps/web/features/messages; API is GET/POST /api/v1/workspaces/:id/messages.
- Migration 20261219000000_messages is applied to the local worklane and worklane_test databases only.
- New messages arrive by polling every 4 seconds while the chat is open. No unread badges, editing, deleting or attachments. Each conversation shows the latest 200 messages.
- Passed: typecheck, lint, 11/11 API tests on PostgreSQL. Not run: browser or visual QA. Uncommitted, on main.

## Board redesign from the owner's reference image (19 December 2026, Claude Code)

- The Kanban board is now the default page; Overview is hidden (its code is kept in dashboard-content.tsx).
- New shell: icon rail (layout/rail.tsx), projects/team/time panel (layout/sidebar.tsx), top bar, and a project header with tabs and Board/Table/List (task-workspace.tsx). Colors are the existing tokens.
- Not copied from the image because there is no data for them: online status, view and attachment counts. Cards show priority, due date and comment count instead.
- Passed: typecheck, lint, web build, format check. Not run: tests, browser or visual QA. Uncommitted, on main.

## Category 11-B web connected to the API, ready for QA (18 December 2026)

- With NEXT_PUBLIC_API_BASE_URL set (it is in apps/web/.env.local) the web app uses the API: sign up, sign in, reset, invitations, sign out and every dashboard action. Without it, the browser demo runs as before.
- New: GET /api/v1/workspaces/:id/snapshot; apps/web/features/api; dashboard/data/api-provider.ts. Comment limit is now 4000 characters.
- Run: start Docker Desktop, then pnpm dev (web 3000, API 4000).
- Passed: typecheck, lint, build, format, 10/10 API tests on PostgreSQL, and a non-browser end-to-end script that drove the web data provider against the API (owner and invited viewer). Not run: any browser test, real email.
- Set AUTH_SECRET in apps/api/.env, or every API restart signs everyone out. Without SMTP settings no email is sent; share invitation links with Copy link on the Team page. Password reset needs SMTP.
- Next: QA of the connected app, then Category 11 review. Uncommitted, on main.

## Category 11-A database ready for review (18 December 2026)

- The API stores everything in PostgreSQL when DATABASE_URL is set, and in memory otherwise.
- Prisma 7 (apps/api/prisma). Migrations are hand-written SQL and are the source of truth; do not use `prisma migrate dev` or `db push`, which would drop the foreign keys and indexes the schema file does not declare.
- Tenant tables use forced row-level security; each query binds its workspace inside a transaction. The API refuses a superuser or BYPASSRLS connection.
- Apply migrations with the owner role: `DIRECT_URL=... pnpm --filter @worklane/api exec prisma migrate deploy`.
- Database tests: set TEST_DATABASE_URL (app role, local worklane_test database), then pnpm test.
- Passed: 10/10 tests against PostgreSQL 17, conventions check, typecheck, lint, build, API start. Uncommitted, on main.
- Added: @prisma/client, @prisma/adapter-pg, prisma. Install scripts allowed for prisma and @prisma/engines.
- Next: connect the web app to the API. It still uses the browser demo data.

## Category 10 complete for review (18 December 2026)

- 10-H: in-process job queue with retries for email, drained on shutdown (apps/api/src/jobs).
- 10-I: reset tokens redacted from request logs, bounded auth bodies, security headers, API_TRUST_PROXY, and committed tests (apps/api/test).
- Run: pnpm test (node:test, in memory, no network or database).
- Passed: test (9/9), typecheck, lint, build, format check. Independent review of authentication and tenancy is still required. Uncommitted, on main.
- Next: Category 11 (database, then connect the web app). It needs Docker or another PostgreSQL.

## Category 10-G ready for review (18 December 2026)

- API for documents, time entries, one timer per person, issues, test cases and a report summary (apps/api/src/records, packages/api-contracts/src/records.ts).
- People change only their own time; owners and admins may change anyone's. A project with linked records cannot be deleted.
- In memory until Category 11. Passed: typecheck, lint, build and the throwaway API smoke test. Uncommitted, on main.
- Next: 10-H background jobs, 10-I hardening and committed tests.

## QA fixes and Category 10-F (18 December 2026)

- Branch main (the owner committed and pushed earlier work). These changes are uncommitted.
- Fixed C7-01 to C7-05 from docs/QA_REPORT_CAT07-08.md; not yet retested in a browser. C7-06 to C7-25 stay open.
- 10-F: API for comments, subtasks and per-user notifications (apps/api/src/work). In memory until Category 11.
- Passed: typecheck, lint, build and the throwaway API smoke test.
- Next: 10-G documents, time, issues and reports.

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

## Local database setup

- Environment-only setup on `main`; existing application changes preserved. Docker Desktop started; `wsl --status` reports docker-desktop / WSL 2. `docker info` succeeded. Docker client/server 29.10.2; PostgreSQL 17.12 (`postgres:17-alpine`).
- Steps 1–8 PASS after recovery: downloaded official image, generated five distinct 40-character alphanumeric passwords in ignored `infrastructure/database/.env`, started Compose and confirmed healthy PostgreSQL bound only to `127.0.0.1:5432`.
- Initial pull failed because docker-credential-desktop was missing from the shell PATH; adding Docker's resources/bin to the process PATH resolved it. No permanent PATH change. Initial bootstrap failed with `/bin/sh^M`; converted only `init/00-bootstrap.sh` to LF and added the targeted `.gitattributes` rule. Recreated only the new `database-postgres-1` container and `database_worklane_pgdata` volume from this setup; no other containers/volumes removed.
- Applied `migrations/0001_foundation.sql` inside the container over TCP as `worklane_owner`, with `ON_ERROR_STOP=1` and a single transaction. Ran `scripts/verify-conventions.sql` as owner with `ON_ERROR_STOP=1`: zero rows. Verified authenticated `worklane_app` connection to `worklane`, `rolsuper=false`, `rolbypassrls=false`. An extra initial verification expression hit constant-folding division-by-zero; the corrected role query passed.
- Set one `DATABASE_URL` line in ignored `apps/api/.env` using app credentials; other lines preserved. No secrets printed or committed. Files changed by setup: `.gitattributes`, `infrastructure/database/init/00-bootstrap.sh` (line endings only), `infrastructure/database/.env`, `apps/api/.env`, `HANDOFF.md`.
- Local foundation database is ready. Category 11 application schemas/repositories/API integration remain another agent's work. No packages installed, application code edited, commits or pushes. Future shells can use `C:\Program Files\Docker\Docker\resources\bin\docker.exe`, or add that directory to their process PATH (including for the credential helper). No reboot/update/sign-in action is required based on the checks run.

## Category 11 QA defects fixed, ready for retest (2026-12-19)

Muse's `docs/QA_REPORT_CAT11.md`: all 12 items PASS, 2 Medium and Low defects. Fixed by Claude Code (uncommitted):

- C11-01: `GET /api/v1/features` returns `{ email }`; without SMTP forgot-password says no link was sent.
- C11-02: the timer refusal names the other workspace. A timer left in a workspace the person can no longer open is dropped so they can start a new one.
- C11-03 to C11-09: reset page without token, sign-in link after reset, mismatch error tied to its field, demo wording hidden when connected, revoke confirmation, sign-out failure message, blank name refused, malformed invitation ids return 400 (not 500).
- C11-10: copy-link fallback, accept lands in the joined workspace, non-managers told why the invitation list is empty, typed dates kept after a refused save, neutral save error, Viewer role spelled out separately.
- Left open: expired invitations are not shown as expired, re-invite replaces the old link (intended), C7-06/C7-07 residuals and other C7 Lows.

Checks: typecheck 8/8, lint 5/5, build 5/5, format PASS; API tests 10/10 on PostgreSQL and 9 pass + 1 skipped in memory; non-browser web-to-API end-to-end PASS. Browser retest NOT run (QA). The API on port 4000 was not listening at the end; start it with `pnpm --filter @worklane/api dev`.

## Category 11 retest PASS (2026-12-19)

Muse retest (`docs/QA_REPORT_CAT11.md` section 7): C11-01 to C11-10 and the smoke and Admin checks PASS; typecheck, lint, format PASS. QA verdict: safe to commit. Nothing committed; commit needs the owner's instruction.

Still open in Category 11's scope (`docs/ROADMAP_SCOPE.md`): development seed; backup and restore drill (`infrastructure/database/scripts/` exist but have not been run). Also open: expired invitations show no expired state; `AUTH_SECRET` and SMTP unset.

## Category 11 seed and restore drill (2026-12-19)

- Backup/restore drill PASS after fixing both scripts in `infrastructure/database/scripts/` (backup now takes `BACKUP_URL` with an RLS-bypassing role and never leaves a half dump named `.dump`; restore keeps owners and grants). Details in `docs/database/08-pooling-and-backup.md`.
- Seed: `apps/api/scripts/seed.mjs` (`pnpm --filter @worklane/api seed` with `SEED_PASSWORD`); local databases only. Run twice on `worklane_test`: created, then unchanged. Not run on the development database.
- Left in local PostgreSQL: database `worklane_restore_drill`, and `/tmp/drill`, `/tmp/drill2` in the container (test data only).
- Category 11 is ready for the owner's review. Nothing committed.

Commit (2026-12-19): the owner asked for one; Category 10 and 11 work is on branch `feat/api-and-database`, not pushed. Earlier "nothing committed" notes are superseded.

## Board lists and interface refresh (24 December 2026)

- Pushed on branch feat/board-lists-and-ui; main unchanged.
- Before a hosted deploy, apply the pending migrations (20261223000000 to 20261224000300) with the owner role, then deploy the API before the web.
- Passed: lint, typecheck, build, API tests (10 passed, 1 database test skipped). Not run: database tests, browser checks.

## Sign-in flow and phone layout (26 December 2026)

- apps/web/proxy.ts sends visitors with no session cookie from / to /sign-in when the API shares the web host; a neutral splash replaces the board skeleton until the session is known.
- Phone fixes from code review: header space, task tabs, closed messaging bar, 16px fields on touch screens.
- Passed: web typecheck, lint; curl check of the redirect. Not run: build, browser checks. Nothing committed.

- Added a WhatsApp share action (card menu and task panel, wa.me link) and an auth loading skeleton (app/(auth)/loading.tsx). Typecheck and lint pass; not checked in a browser.

- Added the public website (app/(site): /home, /pricing) with sample plans; signed-out visitors to / see it. No billing yet. Typecheck, lint and curl checks pass; not checked in a browser or with a production build.

- Redesigned the public website (dark hero, animated app preview, bento features, steps, pricing, FAQ; app/(site)/site.css). Typecheck, lint, curl pass. Not viewed in a browser.

## 2026-12-26: website rebuilt around the real dashboard

- `/preview` renders the real workspace on read-only sample data (`apps/web/features/preview`). On that path `connected` is false, so it makes no API calls. The website shows it in an inert, scaled iframe.
- Website has light and dark modes, full-width layout and the existing React Bits components (Grainient, BorderGlow, SpotlightCard, Counter, ClickSpark). No new dependencies. `product.tsx` was removed.
- Passed: web typecheck, lint, Prettier; `/home`, `/pricing`, `/preview` returned 200. Not run: browser/visual check, production build.
- Open: visual review; mobile app content to be added by the owner later.

## 2026-12-26: navy dark theme

- The `.dark` tokens in `apps/web/app/globals.css` now match the website (navy surfaces, light-blue primary). Light theme unchanged. Lint passed; not visually checked.

## 2026-12-26: website header and button motion

- New `site-header.tsx`: gathers into a floating bar on scroll, active-section pill, phone menu, smooth scroll for in-page links. CSS hover/press animations on buttons. Typecheck and lint passed; not visually checked.

## 2026-12-26: website hero redesign

- Beams and light rings, rotating team headline, scroll-driven tilt on the live preview, floating activity cards (`hero-art.tsx`). Typecheck and lint passed; not visually checked.

## 2026-12-26: three steps section

- `steps.tsx`: a drawing per step, gradient numbers and a line that draws on scroll. Typecheck and lint passed; not visually checked.

## 2026-12-26: website footer

- `site-footer.tsx`: link columns, language chips, large wordmark, smooth back to top. No legal pages yet. Typecheck and lint passed; not visually checked.

## 2026-12-26: website questions section

- `faq.tsx`: two columns, six questions, one open at a time. Typecheck and lint passed; not visually checked.

## 2026-12-26: theme change animation

- `lib/theme-transition.ts`: circular View Transition from the pressed control, used by the website button, the app theme switcher and the D key. Typecheck and lint passed; not visually checked.

## 2026-12-26: website pricing

- `plans.tsx`: monthly/yearly switch, team size slider with totals, highlighted Pro card. Prices remain samples. Typecheck and lint passed; not visually checked.

## 2026-12-26: dashboard backdrop

- Static version of the website hero light (no rings) behind the dashboard (`--app-glow` in `globals.css`), both themes. Lint passed; not visually checked.

## 2026-12-26: header avatar and blue accents

- Header profile button shows the avatar only (name is in the panel). Purple removed from website, dark tokens and avatar colours. Typecheck and lint passed; not visually checked.

## 2026-12-26: auth backdrop

- Grainient replaced by a navy and blue-beam CSS backdrop. The profile popover under the header avatar was already in the tree (changed 16:50 outside this step); typecheck and lint pass. Not visually checked.

## 2026-12-26: slow theme change on website

- `Backdrop` remounted Grainient per theme (new WebGL context and shader compile inside the transition). Removed the `key`; colours now update in place. Typecheck and lint passed; speed not measured.

## 2026-12-26: lighter auth artwork

- Auth column now uses `blue-timeline-transparent.webp` (animated) and `.avif` (reduced motion), made with the installed `sharp`. Originals kept; no new dependencies.

## 2026-12-26: preview auto-advance

- The website preview moves to the next screen every 2s, inside the same iframe (history.replaceState, no reload). Pauses on mouse hover, off screen and with reduced motion. Typecheck and lint passed; not visually checked.

## 2026-12-26: light board contrast

- Light tokens: white cards, bluish canvas and columns, stronger border; columns have a border and shadow in light mode. Dark unchanged. Lint passed; not visually checked.

## 2026-12-26: company pages

- `/privacy`, `/terms`, `/about`, `/contact`, linked from the website footer only. Drafts, not legally reviewed. Set `CONTACT_EMAIL` in `_components/page-text.tsx`; company name and country still to add. Account deletion is promised by request only (no in-app feature). Typecheck and lint passed; not visually checked.

## 2026-12-26: task panel layout

- Task dialog widened to max-w-6xl; comments and activity on the right, properties and actions at the foot of the left column. Typecheck and lint passed; not visually checked.

## 2026-12-26: task title banner

- `DialogContent banner`: large task title on a tinted band with the project as a tag. Delete button now sits in the action row. Typecheck and lint passed; not visually checked.

## 2026-12-26: task panel scrolling

- Comment and activity lists scroll inside the task dialog (40vh and 12rem). Typecheck and lint passed; not visually checked.

## 2026-12-26: task panel centred

- Task dialog is centred at 92vh, title and project on one row, tighter spacing. Typecheck and lint passed; not visually checked.

## 2026-12-26: task panel centred

- Task dialog is centred at 92vh, title and project on one row, tighter spacing. Typecheck and lint passed; not visually checked.

## 2026-12-26: task panel auto height

- Height follows content (max 90vh), comments fill the right column and scroll, activity moved under the left column actions. Typecheck and lint passed; not visually checked.

## 2026-12-26: comment editor

- Comments: bold/italic/list toolbar, image and document attach. Files are saved as task attachments (2 MB each) and linked from the comment by a `📎 name` line; deleting the file leaves the line as text. Typecheck and lint passed; upload not tested in a browser.

## 2026-12-26: checklist and editor toolbar

- Checklist items can be ticked in the task view by anyone who can write; adding and removing stays in edit. Smaller comment toolbar. Typecheck and lint passed; not clicked through in a browser.

## 2026-12-26: renamed to TrueTeams

- UI text, emails, translations, docs and package names (`@trueteams/*`). Kept: database/role names (`worklane_*`), applied migrations, `infrastructure/database`, browser storage keys, Render service name, repo and folder names, past reports. Backup: `../Worklane-backups/pre-rename-2026-12-26.tar.gz`. Typecheck, lint and tests passed; dev servers need a restart.

## 2026-12-26: database renamed

- Local Postgres: databases `trueteams*`, roles `trueteams_*`, volume `database_trueteams_pgdata` (old volume `database_worklane_pgdata` kept). Foundation migration checksum updated locally. Owner role password reset to the value in `infrastructure/database/.env`.
- **Neon staging still has `worklane_*` roles** (`apps/api/.env.staging`). Rename them there before deploying any new migration.
- Backup: `../Worklane-backups/db-pre-rename-2026-12-26.sql.gz`.

## 2026-12-26: cPanel readiness check (nothing deployed)

- `pnpm build` passed; `require()` of `apps/api/dist/app.js` passed on local Node 26 (Passenger loads apps with require; needs server Node 20.19+).
- Open before deploy: PostgreSQL location and version (16+ for `setup-hosted-db.mjs`, local is 17); `workspace:*` means cPanel's npm install cannot be used, use pnpm over SSH or upload a prepared build; set `NEXT_PUBLIC_API_BASE_URL` and `API_PROXY_URL` before the web build; run one API instance (email queue and rate limits are in memory).
- `apps/web/server.js` reads `HOSTNAME`, which Linux may set to the machine name when run outside Passenger.

## 2026-12-26: logo

- `components/logo.tsx` on website header/footer and auth pages; monogram on the loading splash, favicon.ico, icon.svg and apple-icon.png. `public/Trueteams Logo Dark.svg` is a white-lettering copy of the logo. Not visually checked in a browser.
- Dashboard: the sidebar workspace button shows the monogram (switcher unchanged); no logo in the header.
- Dark mode uses all-white logo and monogram (`* Dark.svg` files).
