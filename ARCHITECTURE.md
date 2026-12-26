# TrueTeams Architecture

## Implemented foundation

The repository is a pnpm/Turborepo monorepo. `apps/web` owns the Next.js App Router UI. `apps/api` owns the NestJS HTTP API and currently exposes a health endpoint. `packages/types`, `packages/validation`, and `packages/api-contracts` are framework-independent shared packages. Root configuration owns workspace scripts, TypeScript defaults, linting, formatting, and task orchestration.

Database assets in `infrastructure/database` and related docs are a foundation/reference layer. The Prisma schema is explicitly reference-only. The API does not yet connect to PostgreSQL or Prisma. CI workflows in `infrastructure/ci-templates` are templates and are not active GitHub workflows.

## Web dashboard demo

The App Router serves the dashboard at `/` and design examples at `/design-system`. Under `apps/web/features/dashboard`, layout handles navigation, panels handle interactions and widgets render workspace data. The URL selects workspace and project or section. The provider resolves workspace IDs against its available demo workspaces.

`model.ts` defines DashboardProvider. The demo implementation seeds relative dates once and stores updates per workspace in localStorage. Replace the provider at the WorkspaceApp boundary for API integration. Production authorization and tenant isolation must be enforced on the server. Use fictional data only.

## Planned boundaries

- Web routes compose feature modules; reusable UI and design primitives remain separate from feature behavior.
- Feature data access uses typed provider interfaces. Mock providers serve the demonstration; API providers will implement the same contracts.
- NestJS modules own business/API concerns. Shared packages may define transport contracts and validation schemas but must not import either application.
- PostgreSQL is the system of record. Prisma is the planned application ORM; hand-managed SQL may own policies/extensions that Prisma does not represent. A migration ownership strategy is still required.
- Tenant identity is derived and authorized server-side, then propagated through application/database boundaries. RLS policies must be tested with non-owner application roles before production use.
- Realtime delivery is planned behind API/domain events and tenant-scoped channels. Provider/protocol selection is open.
- A future React Native/Expo client should consume stable API contracts and shared domain types, not web UI packages.

## Repository map

```text
apps/web/                  Next.js web application
apps/api/                  NestJS API foundation
packages/types/            Shared domain primitives
packages/validation/       Shared runtime validation
packages/api-contracts/    Shared API DTOs and errors
docs/                      Product, architecture, security, testing, operations
infrastructure/database/  PostgreSQL bootstrap and reference assets
infrastructure/ci-templates/ Inactive CI templates
```

## Kanban board

`apps/web/features/kanban` uses the workspace provider. The demo provider fills missing fields on older tasks when reading them and persists the updated shape on the next save. Manual order follows the stored task array. Filters and sort options only change presentation. Moving a task to Done sets its completion flag. Reopening from the dashboard returns it to To do.

Drag by the grip or focus it and use Left and Right to change stage. In Manual order, Up and Down change position within a stage. The pencil opens the inline editor. Escape cancels an edit.

## Task details and collaboration

`apps/web/features/tasks` owns task detail sections and demo collaboration mutations. Dashboard panels lazy-load the detail view and look up the selected task in current provider state. Properties, description, checklist, comments and activity remain separate components; a shared action hook handles pending state and persistent errors. Reusable textarea and dialog surfaces live in `components/ui`.

Typed workspace changes drive both dashboard and detail updates. The demo provider attributes comments to the current viewer and records activity only after a valid mutation; localStorage writes must succeed before updated state is returned. Older tasks receive empty collaboration fields on load. Checklist items are lightweight task steps, not independently assigned tasks. Comments are plain text; production permissions, realtime delivery, attachments and mentions are not implemented.
