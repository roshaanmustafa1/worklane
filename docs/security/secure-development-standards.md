# Secure development standards

Baseline: OWASP ASVS Level 2 and the OWASP API Security Top 10.

## General

- `SD-1` TypeScript `strict` MUST stay enabled. No `any` or unchecked casts on data crossing a trust boundary.
- `SD-2` All external input (body, query, params, headers, cookies, webhooks, queue messages, uploaded files, third-party responses) MUST be validated at runtime against a schema before use.
- `SD-3` Deny by default: routes, CORS origins, file types, redirect targets and outbound hosts are allow-listed.
- `SD-4` Errors returned to clients carry a stable code and request ID, never stack traces, SQL, or internal identifiers.
- `SD-5` No home-grown cryptography or session handling where a maintained library exists.
- `SD-6` Every change that adds an entry point, a role, a data type holding personal data, or an outbound integration needs a short threat note in the PR: who can call it, what can go wrong, what stops it.

## NestJS API

- `API-1` Global authentication guard. Public routes opt out with an explicit, greppable decorator.
- `API-2` Global `ValidationPipe` with `whitelist`, `forbidNonWhitelisted` and `transform` (or an equivalent schema pipe). This blocks mass assignment.
- `API-3` Response DTOs are explicit. Never serialize Prisma models directly.
- `API-4` Rate limits per IP, user and organization, with tighter limits on authentication, invitation, export and search. Limits MUST be shared across instances.
- `API-5` Request body size, pagination size, query depth and execution time are bounded.
- `API-6` Security headers set; CORS lists exact origins and never combines a wildcard with credentials.
- `API-7` API documentation endpoints are disabled or authenticated in production.

## Next.js web

The installed version differs from older releases (for example, `middleware` is now `proxy`). Check `node_modules/next/dist/docs/` before implementing.

- `WEB-1` Data access lives in a `server-only` layer that enforces authorization and returns minimal DTOs.
- `WEB-2` Every Server Action and Route Handler is treated as a public endpoint: authenticate, authorize and validate inside it. A page-level check does not cover it.
- `WEB-3` `proxy` is for redirects and headers. It MUST NOT be the only authorization layer.
- `WEB-4` `NEXT_PUBLIC_*` values are public and frozen at build time. No secrets.
- `WEB-5` A Content Security Policy MUST be set. Prefer a nonce-based policy; it forces dynamic rendering, so record the trade-off. No `unsafe-eval` in production.
- `WEB-6` No `dangerouslySetInnerHTML` with user content unless sanitized by a reviewed sanitizer. User-supplied URLs are restricted to `http`, `https` and `mailto`.
- `WEB-7` Personalized or tenant-scoped responses MUST NOT enter a shared cache. Any cache key includes the organization ID, and the user ID where results differ per user.
- `WEB-8` The web app calls the API; it does not connect to the database directly.

## Data layer (Prisma / PostgreSQL)

- `DB-1` Parameterized queries only. `$queryRawUnsafe` and `$executeRawUnsafe` are banned; raw SQL uses tagged templates and needs a second reviewer.
- `DB-2` Separate roles for migration (DDL) and runtime (DML). The runtime role is not a superuser or table owner.
- `DB-3` TLS to the database outside local development. Encryption at rest for data and backups.
- `DB-4` Migrations are forward-only, reviewed, and backward compatible with the previous release (expand, migrate, contract).

## Files and outbound requests

- `IO-1` Uploads: size limit, content sniffing, allow-listed types, generated object names, private bucket, short-lived signed URLs, malware scan before download is offered.
- `IO-2` Serve user files from a separate origin with `Content-Disposition: attachment` unless the type is known safe.
- `IO-3` Server-side requests to user-supplied URLs (webhooks, imports, link previews) MUST block private, loopback, link-local and metadata addresses after DNS resolution and on every redirect.

## Containers

- `CT-1` Multi-stage builds, minimal base image pinned by digest, non-root user, no secrets in layers, `.dockerignore` excludes `.env*` and `.git`.
- `CT-2` Read-only root filesystem and dropped capabilities where the platform allows. Health checks defined.

## Privacy

- `PR-1` Keep an inventory of personal data: field, purpose, retention, processor.
- `PR-2` Support tenant data export and deletion, including a documented handling of backups.
- `PR-3` Production data MUST NOT be copied to development, test or AI tools.
