# Worklane QA Report — Categories 07–08 (Frontend)

**Audit date:** 18 December 2026
**Checkout:** `master`, HEAD `1dd954e feat: integrate Worklane foundation and project standards`, Categories 07–10 work uncommitted, local-only (no GitHub remote)
**Scope:** frontend design and behaviour only — Category 07 (projects/workspaces) and Category 08 modules A–J (task list, calendar, timeline, team/invitations, notifications, documents, time, reports, QA, settings), plus the design-only account screens and 404 page. All data is browser-local demo data; missing API/email/permissions are by design and not reported. Screen text that wrongly suggests something was sent, server-saved or enforced **is** reported.
**Method:** read `AGENTS.md`, `HANDOFF.md`, `TASK_TRACKER.md`, `TECHNICAL_DEBT.md`, `docs/ROADMAP_SCOPE.md`; recorded `git status`; ran the four gates; static review of the new feature code (`features/projects`, `features/workspaces`, `features/views`, `features/auth`, `dashboard/data/{projects,workspaces,modules,module-storage}`, `dashboard/{dates,notifications,routing}`); browser testing authorized by the owner for this task (localhost only, fake `QA-TEST` data) in headless Microsoft Edge 159 via CDP on the owner's PC with a throwaway profile (`C:\wlqa-edge`, removed after the audit), console errors recorded. QA is read-only on implementation; this report is the only file QA wrote in the repo.

**Environment note:** the dev server initially returned the default Next.js 404 for the account routes because a production build had overwritten the shared `.next` directory of the long-running dev process. QA restarted the dev server (`pnpm --filter @worklane/web dev`, per the brief's start instruction); all routes then served correctly. This was stale server state, not an app defect, and no finding below rests on it.

## 1. Verdict per item

| # | Item | Verdict | Evidence summary |
| --- | --- | --- | --- |
| 1 | Projects and workspaces (Cat 07) | **PASS** (defects C7-01, C7-06…C7-08) | Project create/edit/archive/restore/delete all work and persist; duplicate names (case-insensitive) and whitespace names rejected inline with the form kept open; archived projects leave the sidebar; delete is offered only for task-less projects. Workspace create switches into the new workspace, rename persists, duplicate names rejected, user-workspace delete lands on a seed workspace, Back afterwards is safe, seed-workspace delete is disabled with explanation. Brand-new workspace shows empty states everywhere. **But** deleting a task-less project orphans its documents/issues (C7-01). |
| 2 | Task list: filters, sorting, selection, bulk edit | **PASS** (C7-09…C7-11) | Project filter matches storage exactly (9/9); search narrows correctly; Due sort ascending/descending verified against stored dates with `aria-sort` present; status + priority filters AND-combine (4 To-do, 3 To-do+High, storage-checked); column visibility hides/restores and persists after reload; List/Table modes switch; filter-empty state present; bulk priority update applied to both selected tasks; row click opens task detail. |
| 3 | Calendar and Timeline | **PASS** (C7-02, C7-12, C7-13) | Month navigation Dec 2026 → Jan 2027 (31 January day cells) → Nov 2026 → Today returns to December; week view shows 7 days with "Week of Dec 14, 2026"; selecting Dec 18 lists its 2 tasks; due-date reschedule to Dec 21 saved (start untouched); timeline range navigation moves Dec 7–Jan 3 → Dec 14–Jan 10 → back; start-after-due is rejected and data unchanged; valid date save persists. **But** focus falls to BODY after "Save dates" (C7-02). |
| 4 | Team: member tasks, invite form, revoke | **PASS** (C7-14) | All four members listed; "View tasks" shows Mia Chen's open task matching storage; invalid email blocked by native validation with message; valid invite becomes a pending invitation and persists after reload; case-variant duplicate rejected ("This email already has a pending invitation."); revoke removes it. Copy is honest: "Demo only: no email is sent and no access is granted." |
| 5 | Notifications | **PASS** (C7-23) | All/Unread filters correct (2 unread, 3 read); marking one read moves the header bell 2 → 1 unread; task link opens the task (`?task=` in URL), project link navigates to the project view; Mark all as read → bell "0 unread", button disables, Unread tab shows its empty state; Mark unread restores the count. Bell, panel and view share one source, so counts cannot diverge. |
| 6 | Documents | **PASS** (C7-15) | Create (workspace-level and project-level), view body, edit body, delete (with confirm) all work and persist; search matches body text ("quarterly" finds only the right document); project filter isolates project documents. |
| 7 | Time | **PASS** (C7-16) | Timer starts, elapsed ticks (00:00:03 observed), survives refresh still running; **a second timer in another workspace is correctly blocked** with the message "A timer is running in another workspace."; discard clears with no entry logged; stop logs a 1-minute entry; manual entries save (45m Dec 17, 30m Dec 10); week totals verified arithmetically (46m this week = 1 + 45; previous week 30m; next week empty state); minutes=0 rejected; edit 45 → 60 updates the week total to 1h 1m; delete removes the entry. |
| 8 | Reports | **PASS** | Every rendered number matched an independent recomputation from storage: total 19, completed 9, overdue 1; per-project progress (Website redesign 5/9, Mobile app 3/6, Launch campaign 1/4); status spread (4/3/3/9); open priority spread (High 4, Medium 4, Low 2); time by project. Project and assignee filters AND-combine; a zero-result combination shows "Nothing to report for these filters." in every section with 0 tiles. |
| 9 | QA: issues and test cases | **PASS** (C7-15, C7-17, C7-18) | Issue create with severity, edit status Open → In progress (other issue untouched), severity and status filters isolate correctly, delete with confirm, persistence after reload. Test case create, result Pass persists after reload, result Fail saves. |
| 10 | Settings | **PASS** (C7-03, C7-19) | Theme Light/Dark switches and persists across reload; notification-preference checkboxes render and toggle; workspace rename/create/delete covered under item 1. Display-name save updates the Overview greeting and avatar initials immediately — **but the form field itself snaps back to the old name** (C7-03). |
| 11 | Account screens | **PASS** (C7-05, C7-20…C7-22) | All five screens render. Sign-in rejects a malformed email natively; sign-up rejects a typed 5-character password (`tooShort`, "Please lengthen this text to 10 characters or more"); password mismatch shows a `role="alert"` error with `aria-invalid`; show-password toggles visibility; every post-submit result is honest ("Sign-in is not connected yet, so you were not signed in", "Sign-up is not connected yet, so no account was created.", "Email is not connected yet, so no link was sent.", "Password reset is not connected yet, so nothing changed."); the invitation screen disclaims upfront ("Invitations are not connected yet, so this preview has no real workspace or sender."); links between sign-in/sign-up/forgot and back to the demo work. **But** the pre-submit copy implies real actions (C7-05). |
| 12 | Unknown URL → 404 | **PASS** | `/definitely-not-a-page-xyz` renders the custom 404 ("Page not found — The page you asked for does not exist or has moved.") with a "Go to the dashboard" link that lands on `/`. Unknown `?view=` values canonicalize to a valid view instead of 404ing (by design). |
| X | Cross-screen checks | **PASS** (C7-04) | At 360, 768 and 1440 px across all 13 views: no horizontal page scroll except the Kanban board at 768 px (C7-04); dark theme spot-checks clean; every visible form field has an accessible label (0 unlabeled found); sidebar contrast measured 16.11:1 (nav text) and 9.95:1 (muted heading) against the navigation background in both themes; project-form Escape closes the form with focus starting inside it; a 60-character project name renders at 360 px without page overflow; Back/Forward across Calendar ↔ Reports works; data survives refresh in every item above. Console: 0 errors, 0 exceptions, 0 warnings, no hydration warnings in all runs. |

## 2. Commands and results

Environment: owner's PC, repo root. No packages installed; no git commands that change state.

| Command | Result |
| --- | --- |
| `git status` | Branch `master`, HEAD `1dd954e`; Categories 07–10 uncommitted (modified docs/config, untracked `features/`, `app/(auth)/`, `app/not-found.tsx`, API work). Recorded at audit start and end (see §5). |
| `pnpm typecheck` | **PASS** — exit 0, 8/8 tasks |
| `pnpm lint` | **PASS** — exit 0, 5/5 tasks |
| `pnpm build` | **PASS** — exit 0, 5/5 tasks; web build lists `/`, `/_not-found`, `/accept-invitation`, `/design-system`, `/forgot-password`, `/reset-password`, `/sign-in`, `/sign-up` |
| `pnpm format:check` | **PASS** — exit 0, "All matched files use Prettier code style!" |
| Unit tests | **BLOCKED** — no test script or test files exist (unchanged); no test setup invented |

Note: Turbo replayed cached task logs whose input hashes match the current tree; the replayed web build log shows a full successful compile (2.1 s) and TypeScript pass for these inputs.

## 3. Defects

### C7-01 · Medium · Projects / Documents / QA · Deleting a task-less project orphans its documents, issues and test cases; editing one silently strips its project

- **Screen/width/theme:** Projects, Documents, QA · 1440 · light
- **Steps:** create project "QA-TEST Orphan" (no tasks) → add a document and an issue to it → delete the project → open Documents → edit the document's title only → save.
- **Expected:** delete is blocked or warned about while documents/issues/test cases reference the project, or they are explicitly unassigned with notice.
- **Actual (browser):** delete succeeds with a confirm that mentions only the project name. The document and issue keep the dead project id in storage, render as "Workspace" / "No project", and disappear from the project filter. The document's edit form shows an empty project select (the stored id matches no option); saving the title-only edit writes `project: ""` — the association is silently destroyed.
- **Evidence:** storage before/after (document `project` = deleted id after delete; `""` after edit); row text "QA-TEST orphan doc — Workspace · Updated Dec 18". Code: `features/dashboard/data/projects.ts:50-58` checks tasks only.
- **Screenshot:** `shots/C7P1-1b.png` (QA evidence folder).

### C7-02 · Medium · Timeline · Focus falls to BODY after "Save dates"

- **Screen/width/theme:** Timeline · 1440 · light
- **Steps:** open "Edit dates" for a task → change dates → Save dates.
- **Expected:** focus stays on the Save button or returns to the task's bar button.
- **Actual (browser):** `document.activeElement` is BODY after save; a keyboard user must tab from the top of the page. Same defect class as the fixed QA-11.
- **Evidence:** focus probe after save; code `features/views/timeline-view.tsx:143-150` keys the form by `task.id + task.start + task.due`, so saving remounts it and unmounts the focused button.
- **Screenshot:** `shots/C7P1B-3.png`.

### C7-03 · Medium · Settings · Display-name field snaps back to the old name after saving

- **Screen/width/theme:** Settings · 1440 · light
- **Steps:** Settings → change "Display name in this workspace" to "QA Tester Name" → Save profile.
- **Expected:** the field keeps showing the saved name.
- **Actual (browser):** the input immediately reverts to "Alex Morgan", which reads as a failed save — although the Overview greeting and avatar initials (QTN) do update immediately and persist. The save works; its feedback lies.
- **Evidence:** field value after save = "Alex Morgan"; greeting contains "QA Tester Name" before and after reload. Code: `features/views/record-form.tsx:52` resets the form on success to the stale `defaultValue` (`features/workspaces/preferences.tsx:27`); the rename is applied to `viewer` only during `normalize()` (`data/storage.ts:157-166`).
- **Screenshot:** `shots/C7P3-10.png`.

### C7-04 · Medium · Kanban board · Page-level horizontal scroll at 768 px

- **Screen/width/theme:** Kanban board · 768 · dark (also light run)
- **Steps:** open Kanban board at 768 px width.
- **Expected:** the board's column grid scrolls internally; the page itself never scrolls horizontally.
- **Actual (browser):** `document.documentElement.scrollWidth` = 953 at `innerWidth` 768; a page-level horizontal scrollbar is visible and the third column is clipped at the viewport edge. The internal grid scroller exists (996 px content in a 697 px box) but the page still expands. 360 px and 1440 px are clean; all other views are clean at 768 px.
- **Evidence:** overflow probe (culprit: board column SECTION right edge 1024); screenshot shows the bottom page scrollbar.
- **Screenshot:** `shots/C7P3B-kanban-768.png`.

### C7-05 · Medium · Account screens · Pre-submit copy implies real email/account/password actions

- **Screen/width/theme:** /forgot-password, /sign-up, /reset-password · 1440 · light
- **Steps:** read the screens without submitting.
- **Expected (per brief and HANDOFF's "say so" rule):** the preview nature is stated before the action, as `/accept-invitation` already does.
- **Actual (browser):** forgot-password says "Enter your email to get a link for a new one." with a "Send reset link" button; sign-up says "Set up your sign-in, then create or join a workspace." with "Create account"; reset says "You will use it the next time you sign in." Only after submitting does the honest text appear ("Email is not connected yet, so no link was sent." etc.). A "Preview build" badge is present, which mitigates but does not remove the implication.
- **Evidence:** rendered copy captured per screen; code `app/(auth)/forgot-password/page.tsx`, `features/auth/auth-form.tsx:39-58` (post-submit honesty), contrast `features/auth/invitation-card.tsx:9-12` (upfront disclaimer done right).
- **Screenshot:** `shots/C7P3-11.png`.

### Low defects

- **C7-06 · Projects · Focus falls to BODY after project delete** (browser). The delete button unmounts with no focus restore (`projects-view.tsx:63-73`); the form-close path does restore focus, delete does not.
- **C7-07 · Projects · No delete affordance or explanation for projects with tasks** (static). The delete button is omitted rather than disabled, so the provider's explanation ("Only a project without tasks can be deleted. Archive it instead.", `projects.ts:52-54`) is unreachable from the UI (`projects-view.tsx:63`).
- **C7-08 · Projects · Form Escape discards unsaved edits without confirmation** (static, `project-form.tsx:55-57`), inconsistent with the card editor's dirty-confirm.
- **C7-09 · Task list · Select-all checkbox has no indeterminate state** (browser: `indeterminate=false` with 1 of 19 selected; `task-table.tsx:262-270`).
- **C7-10 · Task list · Bulk toast overstates how many tasks changed** (static). The provider skips tasks already matching (`demo-provider.ts:40-50`) but the toast reports the full selection count (`task-table.tsx:100`).
- **C7-11 · Task list · Labelling lows** (static): the sort-direction toggle's `aria-label` announces state ("Sorted descending") rather than the action (`task-table.tsx:158-164`); the Due column omits the year, so next-year dates read ambiguously (`task-table.tsx:356-359`).
- **C7-12 · Timeline · Start-after-due feedback is native-bubble only** (browser). The start input's `max` blocks submission and the browser shows its bubble, but there is no inline `role="alert"` error and nothing is programmatically associated with the field; data is correctly unchanged.
- **C7-13 · Calendar · Moving due before start silently clamps the start date** (static, `task-fields.ts:114` via `calendar-view.tsx:199`); the calendar form edits due only, so the span change is invisible until the timeline.
- **C7-14 · Team · Revoke invitation has no confirmation** (browser: revoked with no dialog), while document/time/issue/test-case deletes all confirm (`team-view.tsx:108-121`).
- **C7-15 · Documents/QA · Unsaved drafts are discarded silently** (browser for Documents: typed edit, clicked another document, draft vanished with no prompt, `documents-view.tsx:143-146`; static for QA tab switch, `qa-view.tsx:185-188`).
- **C7-16 · Time · Discard timer has no confirmation** (browser); one misclick loses the elapsed time (`timer.tsx:38-44`). Related static edges: stopping a >24h timer silently records exactly 1440 minutes on the start day, and cross-midnight time books entirely to day one (`modules.ts:182-191`) — browser NOT RUN for those two.
- **C7-17 · QA · Test cases have no filters** (static, `qa-view.tsx:262-341`); issues get status + severity filters, test cases get none. The issue empty state also reads "No issues to show." for both no-data and filter-empty.
- **C7-18 · QA · Identical "Edit"/"Delete" button names on every row** (static, `qa-view.tsx:249-260`, `319-328`): no `aria-label` distinguishes which issue/test case a button acts on for screen-reader users.
- **C7-19 · Settings · Empty/whitespace display name silently accepted** (browser: no alert, field reverts to the previous name; `preferences.tsx:23-29` not `required`, `modules.ts:44-48` allows `""`).
- **C7-20 · Forgot password · No in-UI path to reset-password** (browser: the result links only to sign-in; reset is reachable only by typed URL, so the forgot → reset hand-off cannot be walked in a design review).
- **C7-21 · Sign-up · Mismatch error not associated with the field** (browser: `role="alert"` fires and `aria-invalid` is set, but no `aria-describedby`, and focus stays on the submit button; `auth-form.tsx:71-73,119-123`).
- **C7-22 · Sign-up/Reset · "Show password" reveals both password fields** (browser: both inputs become `type="text"`; single shared `visible` state, `auth-form.tsx:66,94`). Rename to "Show passwords" or split the toggle.
- **C7-23 · Notifications · Mark-all-as-read also sweeps muted kinds and own activity** (static, `demo-provider.ts:52-57`): unmuting a kind later reveals its notifications already read, with no indication. Counts stay consistent.
- **C7-24 · Storage normalization edges (crafted/legacy data only, static):** impossible dates survive normalization (`storage.ts:52-57` regex+finite check vs the round-tripping `isCalendarDay`; a `2026-02-31` task never appears on the calendar grid); duplicate task/module ids are not deduped (`storage.ts:117-120`, `module-storage.ts:36-98`); time entries with malformed `day`/fractional minutes inflate week totals without appearing on any day card (`module-storage.ts:63-69`, `time-view.tsx:24-33,148`); document/issue/test text is trimmed on save, stripping intentional leading whitespace (`modules.ts:35-39`); the documents list ignores the Updated timestamp for ordering (`documents-view.tsx:133`).
- **C7-25 · Copy/coverage lows (static):** Settings rename/create feedback says "Saved." without the browser-local qualifier used elsewhere (`settings-view.tsx:26`); global search covers projects/tasks/people only, not documents/issues/test cases/time entries, though its placeholder states the scope honestly (`panels/search.tsx:11-13`); a brand-new workspace shows a heading-only "Projects" nav section (`sidebar.tsx:112-135`); the auth header link's accessible name changes with viewport ("Worklane" vs "Open the demo", `app/(auth)/layout.tsx:27-30`); task-table column/compact preferences are global across workspaces (`task-table.tsx:29,36-54`); Reports bars key rows by display label, which collides if duplicate project names ever become possible (`reports-view.tsx:32`) — project names are currently unique-checked, so this is latent.

### Verified sound (selected)

- Invitation validation: trim + lowercase, email pattern, 254-char cap, role enum, case-insensitive duplicate detection (`modules.ts:75-85`); no misleading "sent" copy anywhere in the new modules (grep-verified; the only "sent" is the disclaimer).
- Reports arithmetic recomputes live from tasks/time entries with division-by-zero guarded; filters AND-combine across every tile and bar.
- Timer elapsed is recomputed from the stored start timestamp (no interval drift); refresh and cross-tab resume are correct; the cross-workspace second-timer block works in the provider even though the module layer alone would allow it.
- Workspace lifecycle: registry parsing is guarded with seed fallback; delete removes data + backup keys; seed workspaces are protected in UI and provider.
- Archive rules: archived projects are excluded from sidebar, widgets, search and task creation targets; archived project views show an "Archived project." note.
- Auth semantics: correct autocomplete attributes, `method="post"` (passwords never in the URL), password hint wired with `aria-describedby`, form resets after successful submit so passwords do not linger.
- No hardcoded colours outside `globals.css` tokens in the new code; no positive `tabIndex`; no `div`/`span` click handlers; hydration-safe (dashboard gated until client mount; auth/404 use no render-time `Date`/`localStorage`).

## 4. Not tested

- **Screen-reader announcements** — no screen reader available; live-region text and ARIA attributes were verified in the DOM only.
- **Workspace-menu keyboard reachability** of "New or manage workspaces" inside the Base UI dropdown (static suspicion, `sidebar.tsx:83-94`) — NOT RUN; Settings remains reachable via the sidebar nav either way.
- **Rapid notification-preference toggles** (two saves before re-render, `preferences.tsx:52-64`) — NOT RUN; sequential toggling verified.
- **Leap-year February** calendar (2028) and **timer >24h / cross-midnight** stop behaviour — static review only.
- **Auth screens at 360/768 px** visual pass — overflow was measured on the 13 app views; auth routes were checked at 1440 px.
- **Cross-tab sync for the new modules** (documents/time/QA edits in a second tab) — the storage-event path is shared with Cat 02–06 (verified there); not re-run per module.
- **Production runtime** (`next start`) — build passes; a production smoke is recommended before any deployment.
- **Backend (Category 10)** — out of scope for this frontend audit; the API was not exercised.
- **Unit tests** — BLOCKED, no runner exists.

## 5. Repository state

`git status` at audit end differs from audit start only by the addition of this report (`?? docs/QA_REPORT_CAT07-08.md`). QA made no source or config edits, installed nothing, and ran no state-changing git commands. Browser testing used a throwaway Edge profile on the owner's PC, removed afterwards; the owner's browsers and data were not touched. All test data used `QA-TEST` titles inside that throwaway profile.

## 6. Verdict

**All 12 items PASS. No Critical or High defects.** Five Mediums should be fixed before the Category 09 partner demonstration: C7-01 (project delete orphans documents/issues — the only data-integrity issue), C7-02 (timeline focus loss), C7-03 (display-name field snap-back), C7-04 (Kanban page scroll at 768 px) and C7-05 (auth pre-submit copy). The 20 Lows are polish and consistency items suitable for the technical-debt list. The frontend is otherwise coherent: gates green, reports arithmetic exact, timer rules enforced across workspaces, honest demo copy everywhere except the auth pre-submit text, and a clean console throughout.
