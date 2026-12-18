<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Worklane Repository Guidelines

## Project direction

- Worklane is a commercial multi-tenant project and team collaboration SaaS.
- Deliver the web frontend first, backend business logic second, and native mobile third.
- Keep frontend data behind typed providers so mock and API implementations can be exchanged without UI rewrites.
- Read `PROJECT_CONTEXT.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, and `HANDOFF.md` before starting a category.

## Structure

- `apps/web` contains the Next.js App Router application and its UI.
- `apps/api` contains the NestJS API application.
- `packages/types`, `packages/validation`, and `packages/api-contracts` contain shared, framework-independent contracts.
- Root workspace and tooling configuration is shared across all packages.

## Conventions

- Use TypeScript with the shared strict compiler settings. Keep app-specific compiler options in the app's `tsconfig.json`.
- Keep business and transport concerns in their owning app. Put reusable API types and schemas in `packages/` without importing app code.
- Read secrets from environment variables. Commit only `.env.example` files with safe placeholders; never commit real credentials.
- Check `git status` before and after changes. Preserve unrelated work. Do not change branches, merge, commit, or push without explicit authorization.
- Run workspace tasks from the repository root with `pnpm dev`, `pnpm build`, `pnpm lint`, and `pnpm typecheck`.
- Keep components, features, shared UI, data providers, and application routing in separate modules; avoid business data embedded in presentation components.
- Use named exports for shared modules, explicit return/data types at package boundaries, and Zod schemas for runtime input validation when a feature needs validation.
- Use semantic design tokens, accessible HTML, keyboard support, and reduced-motion preferences for UI work.
- Use `pnpm` only; update `pnpm-lock.yaml` with manifest changes. Do not add dependencies until a task needs them.
- Document environment variables in the owning app's `.env.example`; never put credentials in examples, logs, fixtures, or commits.
- Use Conventional Commit messages. Keep documentation accurate about what is implemented versus planned.

## Sequential agent workflow

- Only one coding agent works in the repository at a time. Follow the order recorded in `HANDOFF.md`; do not launch parallel agents or create additional worktrees unless the owner changes this policy.
- Respect file ownership: the active agent may modify files required by its assigned category, but must preserve unrelated staged, unstaged, untracked, and ignored local work.
- Before changes, inspect `git status`, branch/history, relevant files, and existing instructions. Make a local recoverable backup before broad integration or restructuring.
- Never run `git clean`, `git reset --hard`, force push, or destructive checkout operations. Never use `git add -A`. Do not commit, merge, or push without explicit authorization.
- At each meaningful checkpoint, update `HANDOFF.md`, `TASK_TRACKER.md`, `CHANGELOG.md`, and `TECHNICAL_DEBT.md` as applicable.
- Validate only with checks relevant to the task, report commands and results accurately, and label checks not run or blocked. Do not claim browser or database validation without running it.
- Handoff notes must include branch, status, changed files, commands/results, unresolved decisions, and one exact next task.

## Efficient Agent Workflow

- Search for filenames and symbols before reading files. Read only relevant sections and bounded ranges; avoid re-reading unchanged content.
- Keep terminal output focused on relevant diagnostics and errors.
- For Next.js work, consult only the relevant installed documentation sections when version-specific behavior needs verification. Reuse reliable context already established for the same version.
- Prefer source inspection for code changes. Use browser verification only when visual behavior, interaction, or runtime validation requires it, and honor explicit browser-use restrictions.
- Do not generate or run tests unless requested. Do run builds or validations explicitly required by the task.
- Launch subagents only when parallel work clearly benefits the task and the environment permits it. Avoid redundant tool calls and patches.
