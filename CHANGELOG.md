# Changelog

## Unreleased

- Owners and admins can now delete a task, from the card menu or the task details. Its comments, files, checklist, activity and logged time go with it; linked issues stay without the link.

- Added a language choice to the web app (English, Arabic, German, Spanish, French) with right-to-left layout for Arabic, using react-i18next. The choice is kept in the browser.

- Added a per-member performance report on the Team page (completed, on time, overdue, open, time logged), and history of list and due date changes. — Category 01 foundation

- Own lists can be renamed or deleted by their creator or the workspace owner; a deleted list's cards move to To do.
- Fixed: the database refused cards in a project's own list (migration 20261224000400_list_owners).

- Established the pnpm/Turborepo workspace with Next.js web, NestJS API, and shared types, validation, and API contracts packages.
- Added PostgreSQL reference infrastructure and security, testing, operations, and inactive CI-template documentation for integration review.
- Added centralized product, architecture, task, handoff, design, and technical debt documentation.
- Corrected default function privilege setup to execute in the target application database and reconciled role login documentation with SQL behavior.
- No business features, authentication, production database models, or deployment workflows are implemented.

## Unreleased — Category 02-A

- Added a responsive design system preview, Geist typography, central Tailwind theme tokens and a light, dark and system selector.
- Added reusable form, menu, dialog, tooltip, notification and loading components using the existing web dependencies.

## Unreleased — Categories 03 and 04

- Added responsive navigation, workspace switching, project views, search, notifications and profile appearance controls.
- Moved the component library to /design-system and made the personalized dashboard the home page.
- Added local demo tasks, project progress, deadlines, activity, team workload and widget visibility preferences.
- Fixed dropdown dismissal and active navigation styling. Added workspace and view selection to the URL.

## Unreleased — Category 05-A

- Added Kanban board navigation and four task stages with drag handles, keyboard movement, inline editing, filters and sorting.
- Added labels, priority and assignee controls to board cards. The dashboard and board share stored tasks and completion state.
- Changed light navigation to a white surface with a mint selection.

## Unreleased — Category 06-A

- Replaced the task summary dialog with responsive, lazy-loaded task details shared by board and dashboard entry points.
- Added editable task properties and description, checklist creation/completion/removal, comments and task activity.
- Preserved collaboration data during board edits and added defaults for older saved demo tasks. Save failures retain drafts with inline feedback.
- Added a shared textarea primitive and optional dialog width styling. No dependencies added; checks not run by owner instruction.

## Unreleased — QA fixes for Categories 02–06

- Fixed saving descriptions and posting comments.
- Damaged or incomplete saved data now gets defaults or a reset option instead of crashing.
- Open dialogs and tasks are part of the URL, so Back closes them and refresh keeps them.
- Added inline save and validation errors, focus handling, view announcements, tooltip semantics and cross-tab refresh.
- Fixed the lint and typecheck failures.

## Unreleased — Category 07-A

- Added a Projects view to create, edit, archive, restore and delete projects.
- Added a Settings view to create, rename and delete workspaces.
- Archived projects are hidden from navigation and new-task pickers; their tasks stay visible.
- The error page now resets only the current workspace.

## Unreleased — Categories 08-A to 08-C

- Added a task table and list with sorting, filters, column choice, selection and bulk updates.
- Added month and week calendar views with due-date editing.
- Added a project timeline with start dates and schedule editing.

## Unreleased — Categories 08-D to 08-J

- Added a team directory with demo invitations and a full notifications screen.
- Added text documents, a task timer with manual entries and a weekly timesheet, and reports.
- Added manual issue and test-case tracking, plus profile and notification preferences.

## Unreleased — Categories 10-A to 10-E

- Added email and password accounts, workspaces, roles and invitations with Better Auth.
- Added a tenant-scoped projects and tasks API with validation, rate limiting and request logs.

## Unreleased — account screens

- Added design-only sign-in, sign-up, password and invitation screens and a 404 page.

## Unreleased — QA fixes and Category 10-F

- Fixed project deletion with linked records, Timeline focus, the display-name field, Kanban page scrolling and the account-screen preview notice.
- Added comment, subtask and notification endpoints.

## Unreleased — Category 10-G

- Added endpoints for documents, time tracking, issues, test cases and report summaries.

## Unreleased — Categories 10-H and 10-I

- Added background email jobs with retries and graceful shutdown.
- Hardened logging, auth request size, headers and proxy handling, and added API tests.

## Unreleased — Category 11 database

- Added PostgreSQL storage with Prisma, migrations and row-level security.

- Connected the web app and account screens to the API; added the workspace snapshot endpoint.

Category 11 QA fixes (C11-01 to C11-10): honest forgot-password message without SMTP, timer refusal names the other workspace, account and team screen fixes, malformed invitation ids return 400.

Category 11: development seed, and backup/restore scripts fixed and drilled locally.

## Unreleased — Messaging

- Added a whole-team chat and private one-to-one messages, with sidebar entries, a messages table with row-level security, and API tests.

## Unreleased — Navigation simplification

- Removed the sidebar panel; projects are now chosen from a header picker (a single project shows its name).
- Moved the team member avatars next to the board Filter button.
- Hid the Table and List task views for now.
- Projects now have their own team members, added from the project form or the team list in the board.
- Simpler Trello-style board cards, a title-only Add card box at the top of each column, and new cards appear first.
- The Add card box assigns people with @ and adds details with /. Cards show priority and start date, and a task can have several assignees. Labels are no longer shown.
- Replaced the Messages page with a corner messaging dock: conversation list, New message picker and a floating chat window.
- Messages can carry a photo, GIF or file up to 2 MB. Conversations can be marked unread, starred, muted, archived or deleted from your own view.
- Chat shows who is online or when they were last active, whether a private message was seen, and an animation while someone is typing.
- One rounded, soft style across the app: pill buttons, fields and segmented tabs, larger panel corners and softer menus and dialogs.
- Tasks can keep images and documents up to 2 MB, added from the new card box or the task page. The header project menu has a button for a new project.

## Unreleased — Board lists and interface refresh

- Each project can add its own board lists (needs migration 20261224000300_project_lists).
- Added the messaging dock, task files, shared assignees and a full task edit form.
- New blue light theme, pill tabs, smoother transitions and wider board layouts.
