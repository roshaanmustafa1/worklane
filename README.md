# Worklane

Worklane is a multi-tenant project management and team collaboration platform. This repository is a pnpm and Turborepo monorepo with a Next.js web client, a NestJS API, and shared TypeScript packages.

## Repository layout

- `apps/web` — Next.js App Router, Tailwind CSS, and shadcn/ui.
- `apps/api` — NestJS API application.
- `packages/types` — framework-independent shared types.
- `packages/validation` — shared Zod schemas.
- `packages/api-contracts` — shared API request and response contracts.

## Requirements

- Node.js 20.19 or newer
- pnpm 11.25 or newer

## Getting started

Install dependencies with `pnpm install`. Copy `apps/web/.env.example` and `apps/api/.env.example` to `.env.local` and `.env` in their respective app directories, then run:

```bash
pnpm dev
```

The web app uses port 3000 and the API uses port 4000. The API exposes `GET /health` as an operational readiness endpoint.

## Workspace commands

| Command             | Purpose                                 |
| ------------------- | --------------------------------------- |
| `pnpm dev`          | Run the web and API development servers |
| `pnpm build`        | Build shared packages and applications  |
| `pnpm lint`         | Lint all workspaces                     |
| `pnpm typecheck`    | Typecheck all workspaces                |
| `pnpm format`       | Format supported files                  |
| `pnpm format:check` | Check formatting without changing files |

Turborepo builds shared package dependencies before the apps that consume them. Add app-specific environment variables to that app's `.env.example`; do not commit populated environment files or secrets.
