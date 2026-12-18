# Categories 08–15 scope

Supplied by the owner on 18 December 2026. It was proposed detail, adopted as the working scope. Current owner instruction: develop through Category 10, then run QA.

## 08 Remaining frontend modules (typed demo providers)

- 08-A Task list and table views: sorting, filters, column visibility, row selection, bulk status, assignee and priority updates; click opens task detail.
- 08-B Calendar: month and week, project and assignee filters, selected-date task list, due-date editing.
- 08-C Timeline: project start and due bars, date-range navigation, schedule editing. Dependencies and auto-rescheduling deferred.
- 08-D Team and invitations UI: directory, member details, role and status, invite form, pending invitations, workload. Delivery and enforcement are backend work.
- 08-E Notification center: full screen, unread and all filters, read and unread actions, navigation to the task or project.
- 08-F Documents and notes: text documents per workspace or project; list, create, edit, view, search. Collaboration and attachments deferred.
- 08-G Time tracking: timer, manual entries, edit and remove, daily and weekly timesheet, totals. Timer survives refresh; no overlapping timers.
- 08-H Reports: progress, status and priority spread, overdue, workload, time summaries, with filters and empty states.
- 08-I QA and issues: issue create, edit and detail; severity, status, assignee, project, related task; manual test cases with pass or fail.
- 08-J Settings: profile, appearance, notification and workspace preferences; only supported behaviour.

Excluded: workspace and project CRUD (07), billing, platform administration, chat, video, automation, AI and integrations. Every module needs responsive layout, keyboard access, loading, empty and error states. Browser-local actions must not look like email delivery, shared collaboration or server permissions.

## 09 Frontend QA and partner demonstration

Acceptance checklist, lint, typecheck and build, desktop and mobile review, accessibility, cross-view consistency, performance, demo data and walkthrough. Browser testing needs explicit owner instruction.

## 10 Backend business logic

10-A API contracts; 10-B identity and authentication (decide provider and sessions first); 10-C tenancy, roles, invitations, server authorization; 10-D workspaces and projects; 10-E tasks and boards; 10-F collaboration and notification events; 10-G documents, time, issues, reports; 10-H background jobs; 10-I validation, rate limiting, logs, authorized tests. Use repository interfaces; database integration is 11.

## 11 Database and API integration

PostgreSQL and Prisma ownership, schemas and indexes, tenant isolation, repositories, transactions, frontend API providers, real loading and auth states, notifications, migrations, seed, pooling, backup and restore.

## 12 Native apps (React Native with Expo proposed)

Foundation and secure sessions, auth and workspace switching, dashboard and projects, task views and detail, collaboration, documents, time and settings, offline errors, deep links and push, build configuration.

## 13 Cross-platform testing

Flow consistency, auth and isolation, sync, poor network, accessibility, API and timezone behaviour, regression and acceptance report.

## 14 Production readiness

Security, privacy and retention, monitoring and runbooks, load targets, recovery exercises, release checklist, commercial model. Do not invent pricing, providers, compliance or guarantees.

## 15 Deployment

Hosting, environments, database, secrets, domain and TLS, services, CI/CD, rollback, staging checks, monitoring, and production release only with explicit authorization.
