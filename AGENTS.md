<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# TrueTeams

Commercial multi-tenant project and team collaboration SaaS. Deliver web frontend first, backend business logic second, native mobile third.

## Structure and coding

- apps/web owns Next.js App Router UI. apps/api owns NestJS. packages/types, packages/validation and packages/api-contracts are framework-independent. Root owns workspace tooling.
- Use strict TypeScript with shared defaults and app-specific compiler options. Shared packages must not import app code.
- Separate features, UI, routes and data providers. Keep business data behind typed mock/API providers.
- Use named shared exports, explicit boundary types and Zod where runtime validation is needed.
- Use Tailwind and semantic globals.css tokens, accessible HTML, keyboard support and reduced motion.
- Use pnpm only. Keep pnpm-lock.yaml aligned with manifests and add dependencies only when needed. Run workspace commands from the root.
- Read secrets from environment variables. Document them in the owning app's .env.example with safe placeholders. Never expose credentials in logs, examples, fixtures or commits.
- Use Conventional Commits and distinguish implemented behavior from plans.

## Workflow and preservation

- One coding agent at a time. Follow HANDOFF.md. No parallel agents or additional worktrees unless the owner changes this policy.
- At category start, consult relevant sections of PROJECT_CONTEXT.md, ARCHITECTURE.md, TASK_TRACKER.md and HANDOFF.md. Reuse unchanged context.
- Inspect applicable instructions, relevant files, Git status, branch and history before changes. Check status afterward. Preserve unrelated staged, unstaged, untracked and ignored work within file ownership.
- Make a recoverable local backup before broad integration/restructuring.
- Never use git clean, git reset --hard, git add -A, force push or destructive checkout. Branch changes, commits, merges and pushes require explicit authorization.
- Update HANDOFF.md, TASK_TRACKER.md, CHANGELOG.md and TECHNICAL_DEBT.md at meaningful checkpoints as applicable. Handoff includes branch, status, files, commands/results, decisions and next task.
- Honor user-level browser/testing restrictions. Run requested checks and accurately report passed, failed, blocked or unrun checks.
- Search before reading, use bounded output, avoid redundant calls and retain the framework-managed instructions above.
