# TrueTeams Project Context

## Vision

TrueTeams is a commercial SaaS platform for companies, organizations, and independent teams to plan projects, manage tasks, collaborate, and coordinate software delivery and QA. It is intended to support multiple tenants, real-time updates, notifications, reporting, subscriptions, and future Android/iOS apps.

## Users and modules

Target users include independent teams, project contributors, team leads, project managers, QA teams, and organization administrators. Planned modules include projects, tasks, Kanban/list/table/calendar/timeline views, collaboration, documents, team administration, notifications, reporting, time tracking, QA, settings, billing, and platform administration.

## Product and delivery direction

- Web frontend first for a partner demonstration; backend business logic second; native mobile third.
- Frontend demos use realistic mock data behind replaceable typed providers. UI must not depend on mock implementation details.
- Future backend integration should use the API provider with minimal presentation changes.
- The system is multi-tenant. Tenant context must be enforced by server-side authorization and database controls; a tenant identifier supplied by a client is never sufficient authorization.
- Keep the frontend distinguishable from production until connected to production APIs.

## Decisions and proposals

**Established:** product name TrueTeams; Next.js App Router, React, strict TypeScript, Tailwind, shadcn/ui, NestJS, PostgreSQL/Prisma direction, pnpm/Turborepo workspace; API-first modular monolith; web-first/mobile-second; frontend-first implementation.

**Proposed, not approved or implemented:** tenant roles and support access model, exact authentication/session/MFA design, RLS policy rollout, coverage thresholds, mandatory security test suite, performance budgets, RPO/RTO, audit retention and erasure, production hosting and release controls.

**Outstanding:** organization/workspace terminology, Prisma adapter and connection pooling mode, database migration ownership, audit log retention/deletion, security/on-call ownership, branch protection and remote setup, final frontend demo scope.
