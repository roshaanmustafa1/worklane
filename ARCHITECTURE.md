# Worklane Architecture

## Implemented foundation

The repository is a pnpm/Turborepo monorepo. `apps/web` owns the Next.js App Router UI. `apps/api` owns the NestJS HTTP API and currently exposes a health endpoint. `packages/types`, `packages/validation`, and `packages/api-contracts` are framework-independent shared packages. Root configuration owns workspace scripts, TypeScript defaults, linting, formatting, and task orchestration.

Database assets in `infrastructure/database` and related docs are a foundation/reference layer. The Prisma schema is explicitly reference-only. The API does not yet connect to PostgreSQL or Prisma. CI workflows in `infrastructure/ci-templates` are templates and are not active GitHub workflows.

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
