# TrueTeams email notifications V1 — Claude implementation handoff

## Scope aur baseline

Yeh planning report hai. Implementation, migration, runtime QA ya deployment nahi hui. Source inspection main branch ke b8b614c aur local working tree par hui. Live PostgreSQL, deployed grants, SMTP quota aur staging state verify nahi kiye. Owner ki implementation instruction milne par latest AGENTS.md, HANDOFF.md, docs aur Git diff dobara dekho. Ek coding agent, pnpm root commands, existing work preserve karo. Browser, tests aur autonomous checks sirf owner ke rules ke mutabiq. Is report se commit, push ya migration apply karne ki permission nahi milti.

Inspection se pehle modified HANDOFF.md, apps/web/.env.example, apps/web/next.config.ts, turbo.json aur untracked docs/STAGING_PLAN.md, render.yaml the. Inhein overwrite mat karna. Relevant staging config changes owner ke existing changes ke saath reconcile karna.

**Maqsad** — Kisi aur user ko single task assign ya reassign ho to eligible assignee ko ek delayed email mile. Workspace ke baqi logon ko email na jaye. Existing in-app feed aur account flows preserve hon. Assignment aur account mail dono restart-safe banana V1 ka target hai. Account mail migration ko separate rollout step rakho.

## 1. Source se kya mila

| File / symbol | Existing behavior | V1 decision |
|---|---|---|
| packages/api-contracts/src/work.ts, apps/api/prisma/schema.prisma Task, application SQL tasks | Create par assigneeId required, database mein assignee_id NOT NULL. Patch aur bulk mein field optional hai. | Unassigned support ka schema change nahi. Missing patch field ka matlab existing assignee retain karna hai. |
| apps/api/src/work/work.service.ts, change, createTask, updateTask, moveTask, bulkUpdate, validate | Create aur update task save ke baad alag record call karte hain. change stage ke mutabiq updated/completed/reopened deta hai. Bulk save ke baad loop se activities banti hain. Newly assigned user ki membership validate hoti hai. | Action text se assignment infer mat karo. Previous aur next assignee IDs compare karo. Bulk ko explicitly exclude karo. |
| apps/api/src/work/prisma.repository.ts, saveTasks, placeTask, updateTask, addActivity | Save, board placement aur activity ke apne transaction boundaries hain. Version check aur board locking maujood hain. | Same transaction client par task, activity aur eligible outbox insert likho. Stage aur assignee ek PATCH mein change ho sakte hain. |
| apps/api/src/work/work.service.ts notifications, setRead, readAll aur apps/api/src/snapshot.controller.ts | Shared activities se personal feed banti hai. Actor filter aur activity_reads se read state milti hai. Snapshot latest 500 activities deta hai. | Nayi notifications table nahi. Worker exact tenant, user, activity key check kare. Snapshot scan nahi. |
| apps/api/prisma/migrations/20261218000000_foundation/migration.sql, docs/database/06-transactional-outbox.md | outbox_events aur inbox_events SQL mein hain. Dedupe, seq, available_at, lease, attempts, partial indexes aur relay policy maujood hain. Prisma schema aur runtime mein inka active relay nahi mila. | Assignment ke liye existing SQL outbox reuse karo. Docs ka architecture proposed hai. Actual migration source of truth hai. |
| apps/api/prisma/migrations/20261218000100_application/migration.sql | members mein organization_id + user_id unique hai. activities aur activity_reads tenant-bound hain. Former user task par reh sakta hai. | Preference membership se bind karo. Send se pehle membership dobara check karo. |
| apps/api/src/database/client.ts, inWorkspace, connectDatabase | Transaction-local app.tenant_id set hota hai. Superuser aur BYPASSRLS reject hote hain. | Same isolation reuse karo. Relay connection alag ho. |
| apps/api/src/mail/mailer.ts, jobs/queue.ts, auth/auth.ts | Nodemailer TLS aur timeouts configured hain. Mailer.send void hai. In-memory closures, 1,000 limit, 2s/10s/60s retries hain. Better Auth reset, verification aur invite callbacks yahi use karte hain. | SMTP transport reuse karo. Durable job ke andar purana jobs.add dobara call mat karo. |
| apps/api/src/app.ts, app.module.ts, config.ts, health.controller.ts | Bootstrap database ya memory choose karta hai. Shutdown queue drain ke baad DB close karta hai. /api/v1/features ka email flag SMTP configuration batata hai. | Worker lifecycle wire karo. Activity capability alag rakho, existing email flag preserve karo. |
| apps/web/features/workspaces/preferences.tsx, features/dashboard/notifications.ts, features/dashboard/data/api-provider.ts | Notifications settings already hain. Muted kinds device-local hain. Preferences save profile name se bhi linked hai. set-read aur read-all API use karte hain. | Email setting ka separate server mutation banao. Local mute ya profile save ko email consent mat samjho. |
| apps/web/features/dashboard/routing.ts, workspace.tsx, features/api/client.ts, features/auth/auth-form.tsx | Dashboard workspace aur task query params samajhta hai. nextPath local return path support karta hai. Workspace redirects abhi /sign-in par target drop karte hain. Unknown workspace pe first workspace fallback hai. | Existing deep link restore karo. Missing access par unrelated workspace ka task panel mat kholo. |

## 2. Pehle se tay aur proposed decisions

- Owner ne confirm kiya ke @mentions exist nahi karti. Watchers, project membership, comments/status emails, reminders, digest, DM, inbound replies aur workspace broadcast redesign V1 se bahar hain.
- Proposed pilot default **OFF, explicit opt-in**. Global feature switch bhi default off. User ke opt-out ko rollout ke saath kabhi overwrite na karna. Default ON future product decision hai.
- Delay 2 minutes. Read ka matlab exact activity ka server read marker hai. Sirf app active hona ya task dekhna read nahi. Notifications view mein open aur set-read separate actions hain. V1 mein implicit read behavior change nahi karna.
- Self assignment, unchanged owner, bulk endpoint, Done task, missing task, removed membership aur unverified recipient skip. Owner/admin ko extra copy nahi. Viewer agar valid assignee hai to apni email preference manage kar sake.
- Actor aur recipient IDs server se lo. Task save ke waqt opt-in aur send se pehle latest opt-in dono enforce karo. Disabled period ke purane events replay na karo.

## 3. Implementation order

### A. Contracts aur database

1. packages/api-contracts/src mein personal email preference read/patch ke typed Zod contracts aur named exports add karo. V1 mein ek boolean taskAssignmentEmail kafi hai. Capability read-only ho. Request mein user ID, email address ya arbitrary event type accept na karo.
2. apps/api/prisma/migrations mein nayi hand-written SQL migration aur schema.prisma mapping banao. Purani migrations edit mat karo. HANDOFF.md ke mutabiq migrate dev aur db push avoid karo. Owner role se deploy separate authorized operation hai.
3. Nayi notification_preferences table mein tenant_id, user_id, task_assignment_email, updated_at rakho. Unique tenant/user pair, membership composite FK with cascade, app.enable_tenant_rls aur minimum grants rakho. Missing row pilot mein OFF. Removal/rejoin purana consent restore na kare.
4. Existing outbox_events ko typed transaction adapter se use karo. Parameterized SQL existing migration-only schema ke liye suitable hai. Prisma mapping choose karo to DB-owned indexes, defaults aur policies preserve karo. Nayi tenant email_outbox table duplicate na banao.
5. Assignment event ka aggregate task ID ho. Versioned event type mail.task-assigned.v1 aur payload mein activity ID, task version, recipient user ID, membership ID aur actor ID rakho. Tenant envelope se lo. Dedupe key mein event type, task ID, assignment version aur recipient ho. Email address, title, token ya rendered body store na karo. available_at commit ke qareeb 2 minutes baad ho.
6. A → B → A aur bulk reassignment ke liye tasks par assignment_version rakho. Existing rows ko current version se initialize karo. Har assignee change par nayi task version capture karo, bulk/self/disabled cases mein bhi. Unrelated edits par unchanged rakho. Yeh internal field API par expose karna zaroori nahi. Worker event version ko is marker se compare kare. Sirf latest task.version check karne se title edit valid mail cancel kar dega.

### B. Atomic task writes

- apps/api/src/work/repository.ts mein explicit task mutation boundary define karo. Service ek hi activity ID pehle allocate kare. Task data, placement mode, activity aur optional assignment candidate repository ko de. Prisma aur memory repositories same public contract follow karein.
- prisma.repository.ts ke existing save aur placement operations ko transaction-aware helpers mein extract karo. Board lock, position ordering, optimistic version conflict, label normalization aur existing stage action preserve karo. Outer inWorkspace transaction ke andar nayi independent transaction mat kholo.
- Create aur single patch mein task + one activity + eligible outbox row atomic hon. Previous record call double insertion na kare. Version conflict ya insert failure par poora write rollback ho. Email transport kabhi task transaction ke andar na chale.
- Bulk mein assignment marker update karo aur in-app events preserve karo. Email event na banao. Kanban move, comments, subtasks aur normal edits email enqueue na karein. Same owner ko repeated saves new assignment nahi hain.
- Memory repository local development ke liye task aur activity behavior preserve kare. Database absent ho to durable assignment capability false rakho. Web demo se real email nahi jani chahiye.

### C. Personal preference API aur web

- Existing work/collaboration.controller.ts ke workspace route pattern par GET aur PATCH /api/v1/workspaces/:workspaceId/notification-preferences propose hain. Collision se bachne ke liye notifications/:id se separate path rakho. Scope.userId aur scope.workspaceId use karo. Existing guards aur ZodPipe reuse karo. Viewer ko own preference edit ka haq do, task-write permission na do. Dedicated controller ho to app.module.ts mein register karo.
- apps/web/features/workspaces/preferences.tsx mein existing local controls ke neeche separate Email notifications section add karo. Label “Email me when someone assigns me a task”. Workspace ka naam, saved state, loading, error aur disabled reason dikhao. Account emails unaffected hone ki copy rakho.
- features/dashboard/data/provider.ts, api-provider.ts aur demo-provider.ts mein typed preference capability add karo. Existing snapshot mein add karna optional hai. Settings khulne par fetch straightforward hai. Workspace/user change par stale response discard karo. Failed PATCH par previous value restore karo. Existing local muted list, display name aur widgets unchanged rahen.
- Unsubscribe V1 mein authenticated confirmation flow rakho. Link correct workspace ke email settings par le jaye. GET koi mutation na kare. Signed-in recipient ko workspace aur action dikhao. Confirm se same own-preference PATCH ho. Forwarded link kisi aur ka account modify na kare. Password reset, verification aur invites is preference se independent rahen. Login-free one-click unsubscribe future decision hai.

### D. Worker, SMTP aur isolation

- apps/api/src/jobs mein durable relay aur apps/api/src/mail mein assignment handler, shared transport aur template separate rakho. Existing mailer se awaitable direct SMTP send extract karo. Existing memory queue fallback aur durable worker ek job ko dono deliver na karein.
- config.ts aur apps/api/.env.example mein worker connection, activity rollout, budget aur delay config safe placeholders ke saath document karo. DATABASE_URL app role ka rahe. Proposed WORKER_DATABASE_URL ko provisioned login chahiye jis ko trueteams_worker ke limited rights milte hon. DIRECT_URL ya owner credentials runtime mein nahi. Role/grants deployed hain ya nahi abhi unknown hai.
- App role tenant context mein outbox append kar sakta hai, update nahi. Worker role sirf relay tables claim/update kare. Business data app connection ke inWorkspace se fetch karo. Payload ko validate karo. Membership ID, user ID, tenant, task, activity, actor, assigned user, assignment marker aur email verification cross-check karo. Deleted tenant ka outbox row survive kar sakta hai.
- Worker sirf apna event type claim kare. Har 15–30 seconds chhota batch, due time, expired lease recovery, row locking with SKIP LOCKED, unique claim token aur conditional final update use karo. Database transaction release karne ke baad SMTP call karo. Lease SMTP timeout se lambi ho. Shutdown par new claims roko, in-flight sends bounded wait karo, phir dono connections disconnect karo.
- Send se pehle read marker, latest preference, membership, task state aur quota dobara check karo. TrueTeams activity table ko list karke scan mat karo. Reassigned/removed/read cases terminal skip hon. Existing outbox statuses pending, processing, published, dead hi hain. Published ko relay handling complete samjho. Separate sanitized outcome metadata mein smtp_accepted, skipped_read, skipped_preference, stale, quota_exhausted waghera record karo. Skips ko sent count mein na lo.
- Temporary SMTP failures ke liye 1, 5, 15, 60 minute backoff, maximum 5 attempts including first. Permanent failures dead. Auth/config failure par alert aur sending pause. Provider quota par repeated retry loop nahi. SMTP acceptance inbox delivery ki guarantee nahi. Crash after SMTP acceptance duplicate ka risk rakhta hai. inbox_events external SMTP ko exactly-once nahi banata.

### E. Account mail aur shared quota

**Important:** Existing outbox_events.tenant_id NOT NULL hai. Verification aur reset workspace ke baghair hote hain. Fake tenant, arbitrary active workspace aur plaintext auth URLs use na karo.

1. Separate restricted account_mail_jobs table propose hai. Is mein type, recipient reference, expiry, encrypted minimal delivery payload, key version, dedupe, priority, retry aur lease fields hon. API ko enqueue aur relay ko limited processing rights do. Workspace invite ka existing invitation ID aur organization validate karo. Invite link config.appUrl se recreate ho sakta hai. Cancelled, accepted ya expired invite discard karo.
2. Better Auth ke installed version ke callback timing, token lifetime aur invalidation semantics implementation se pehle inspect karo. Verification/reset URL ko reconstruct karna assume na karo. Agar original URL persist karna pade to established authenticated encryption, separate managed server key aur short retention use karo. Success, cancellation ya expiry par secret payload purge karo. Raw token, link, SMTP error body aur recipient address log na karo.
3. auth/auth.ts callbacks durable enqueue await karein, SMTP send nahi. Existing non-enumerating response behavior, no-SMTP development behavior aur invitation acceptance path preserve karo. Better Auth mutation aur enqueue ki atomicity tabhi claim karo jab same transaction actually available ho. Enqueue failures ke liye redacted alert aur safe resend path rakho. Cutover per mail type ho. Legacy queue aur durable write concurrently same email ke liye enable na karo.
4. Shared persistent quota reservation dono queues par SMTP se pehle atomic ho. Nayi worker-only mail quota ledger mein time, channel, attempt ID aur scoped recipient/workspace counters ke liye minimum identifiers rakho. Raw email content nahi. Provider ke reset rules unknown hon to conservative rolling 24h window rakho. Multiple processes/restarts mein same budget honor ho.
5. Owner supplied estimate 50/day first week hai. Proposed pilot ceiling 45 total, maximum 10 activity, 5 activity per workspace, 3 per recipient, 1 per 10 minutes per recipient. Account mail unused capacity use kar sake. Priority reset, verification, invitation, phir assignment. Retry attempts aur ambiguous SMTP outcomes conservatively count karo. Activity overflow skip aur log karo. Account mail expiry se pehle eligible retry karo, budget emergency alert do. Actual provider terms confirm hone ke baad values configure karo.
6. Agar account queue cutover baad mein ho to original in-memory account mail ab bhi restart par lose ho sakti hai. Shared quota ke baghair activity rollout enable na karo. Is milestone ko incomplete V1 label karo.

### F. Email aur return navigation

- HTML + plain text template mein workspace, actor, task title, project, optional due date, View task, manage preferences aur unsubscribe rakho. User text escape karo. Full descriptions, comments aur attachments omit karo. Trusted config.appUrl se /?workspace=<id>&task=<id> build karo. Host request se mat lo.
- workspace.tsx ke dono sign-in redirects mein safe local return path preserve karo. nextPath aur auth-form.tsx reuse karo. Missing workspace membership par generic access message do. Invalid link pe unrelated workspace mein task resolve na ho. Settings link ke liye actual settings view identifier inspect karke routing.ts se align karo. Existing Next.js App Router docs aur apps/web/AGENTS.md follow karo.

## 4. Acceptance checklist for owner review

Yeh expected outcomes hain. Checks execute nahi hue.

| Scenario | Expected |
|---|---|
| Single create ya reassignment to opted-in teammate | Ek existing activity, ek delayed job, sirf new assignee ko email |
| Stage aur assignee same patch mein change | Existing stage activity preserve, eligible assignment email bhi |
| Same owner, self, bulk, board move, comment | Zero assignment emails |
| A → B → A ya bulk change before send | Purana assignment stale, latest eligible event hi send |
| Assignment ke baad title edit | Valid assignment email suppress na ho |
| Mark read ya read-all within delay | Matching activity email skip |
| Task transaction conflict ya rollback | Orphan activity ya outbox job nahi |
| Workspace A unsubscribe | A ki pending mail skip, B aur account emails unchanged |
| Viewer preference, unauthorized member ID | Own preference allowed, doosre user ka update impossible |
| Removed/rejoined member, deleted workspace, completed task | Stale mail cancel, private data leak nahi |
| Worker restart ya two workers | Pending job recover, active lease par parallel duplicate claim nahi |
| Account mail restart, expired auth link | Valid job recover, expired secret discard |
| Quota exhaustion | Assignment skip, account budget protected, no next-day activity flood |
| Logged-out deep link | Sign-in ke baad authorized workspace aur task restore |
| SMTP absent, memory mode, web demo | Real assignment sends nahi, feature state accurate |

## 5. Release order aur handoff

1. Migration aur permissions provision karo. Feature OFF rakho. Existing SQL foundation deployed hone ki tasdeeq karo.
2. Shared transport, budget, durable account lane aur relay lifecycle complete karo. Existing transactional flows preserve karo.
3. Atomic assignment producer, preference API, web toggle, read suppression, template aur links integrate karo.
4. Owner-authorized QA ke baad ek pilot workspace se shuru karo. Pending age, accepted, skipped by reason, retry, dead aur budget usage monitor karo. Rollback mein assignment producer aur sender disable karo, account jobs chalte rahen. Disabled window ki stale jobs replay mat karo.
5. Meaningful implementation checkpoint par HANDOFF.md, TASK_TRACKER.md, CHANGELOG.md aur TECHNICAL_DEBT.md as applicable update karo. Implemented, planned, passed aur unrun clearly distinguish karo.

**Owner ke liye proposed defaults** — Pilot opt-in, two-minute delay, authenticated unsubscribe, bulk email suppression aur unchanged in-app broadcast. Account durability isi V1 ka separate milestone hai. Agar pilot sirf assignment tak limit kiya jaye to remaining account risk clearly disclose karo.
