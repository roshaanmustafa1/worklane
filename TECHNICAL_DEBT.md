# Technical Debt and Open Risks

| ID    | Issue                                                                        | Impact                                                      | Follow-up                                                                                    |
| ----- | ---------------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| TD-01 | Corrected database privilege setup has not been exercised against PostgreSQL | The resulting function privileges are not engine-verified   | Run bootstrap in isolated PostgreSQL and inspect effective/default privileges                |
| TD-02 | Prisma schema is reference-only; migration ownership is undecided            | API/database integration cannot be implemented consistently | Select Prisma major/adapter, pool mode, schema location, and SQL migration workflow          |
| TD-03 | Audit retention and erasure policy is unresolved                             | Privacy and legal obligations cannot be confirmed           | Product/legal define retention, tenant erasure, and backup expiry behavior                   |
| TD-04 | CI templates expect scripts and infrastructure not present                   | Templates cannot pass or be activated                       | Add tests, DB migrate/drift scripts, digest, Gitleaks variable, Dockerfiles, and protections |
| TD-05 | CI targets `main`, repository currently has `master` and no remote           | Workflow triggers and branch protection are not configured  | Owner decides remote/default branch, then align templates                                    |
| TD-06 | ESLint 9 receives an upstream support warning with current Next plugin       | Future compatibility risk                                   | Recheck supported ESLint range on dependency upgrade                                         |
| TD-07 | Product terminology (workspace vs organization) and access roles are open    | Inconsistent UX/contracts/schema risk                       | Decide vocabulary and role model before business features                                    |
| TD-08 | Performance/recovery/coverage figures in docs are proposals                  | Could be mistaken for approved guarantees                   | Obtain owner approval before treating as release criteria                                    |

## Demo limitations

The dashboard stores fictitious data per browser and workspace. The first visit seeds dates. Older tasks receive additive defaults for board and collaboration fields, but storage has no general schema migration or simultaneous editing support. Replace the demo provider with an authorized API before handling customer data.

Category 06 comments and checklist updates are local-only; realtime delivery, server authorization, comment editing/deletion, mentions and attachments are deferred. Comments and activity have no pagination or retention limit yet. Browser storage quotas can reject writes; the UI retains drafts and shows errors. The browser retest of the QA fixes is pending.

Accepted or deferred from the QA report: an open edit form can still overwrite a newer change from another tab (QA-08); decorative card borders stay below 3:1 contrast (QA-10); search has no arrow-key pattern and team workload counts open tasks only (QA-16); reopening a task returns it to To do and dialogs have no exit transition (QA-18).

Category 07 project and workspace changes are browser-local, have no roles or permissions, and are not recorded in the activity log. Member management is not implemented.

Open items from the Categories 02–06 retest: RT-01 (Profile panel needs two Escapes after a direct load), RT-03 (duplicate task ids are not removed on load), RT-04 (discard prompt after a reverted edit), RT-05 (repeated move message may not be re-announced), RT-06 (missing-task errors use storage wording) and RT-07 (cosmetics for hand-edited storage).

The task table renders every matching row; pagination or virtualisation is needed for large lists. Timeline dates are edited with date fields, not by dragging, and task dependencies are deferred.

Category 08 modules are browser-local: invitations are not delivered, roles are not enforced, documents are plain text without collaboration or history, the timer blocks overlap only within one browser, and lists have no pagination.

Category 10: storage is in memory; queued email is lost on restart; rate limits are per process and see a reverse proxy as one client until trusted proxy addresses are configured; a removed member stays assigned to old tasks; tasks have no subtasks or comments API yet; there are no committed automated tests.

QA report docs/QA_REPORT_CAT07-08.md: low findings C7-06 to C7-25 remain open.

Category 10 update: committed API tests now exist. They use node:test, not Jest or Vitest as docs/testing/testing-strategy.md names, and run on memory storage; PostgreSQL integration and isolation suites are Category 11. The job queue is not durable (see docs/database/06-transactional-outbox.md). Trusted proxy depth is set with API_TRUST_PROXY.

Category 11: lists are loaded per workspace and filtered and paged in the API, not in SQL. No outbox events or audit log entries are written yet. Better Auth rate limits and the job queue are still per process. The global tables need owner review.

Category 11 web connection: every change reloads the whole workspace; other people's changes appear when the tab regains focus, not live. The interface does not hide actions a role cannot perform; the server refuses them with a message. Production needs the web app and API on the same site for the session cookie.

Production backups (PITR, encryption, off-host copy, a dedicated BYPASSRLS backup role) are not set up; only a local logical restore drill has run.

## Web translation gaps (25 December 2026)

- Still English: API error messages, some form limit errors built from parts, part of activity history ("moved to ..."), browser tab titles of server pages, the design-system page, typed date shortcuts, demo sample data.
- The saved language applies after first paint, so a brief English flash is possible.
