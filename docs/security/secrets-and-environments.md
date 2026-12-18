# Environment and secrets management

## Environments

| Environment | Data                 | Secrets source                                        | Access                   |
| ----------- | -------------------- | ----------------------------------------------------- | ------------------------ |
| local       | Synthetic seed       | Untracked `.env.local`                                | Developer                |
| ci          | Ephemeral, synthetic | Generated per run; GitHub secrets only if unavoidable | Pipeline                 |
| staging     | Synthetic            | Secret manager                                        | Team                     |
| production  | Real                 | Secret manager, separate account or project           | Named operators with MFA |

No environment shares databases, keys or credentials with another.

## Rules

- `SM-1` Secrets are never committed, baked into images, written to logs, pasted into tickets or chat, or passed as build arguments.
- `SM-2` Only `*.example` files with placeholder values are committed. The current `.gitignore` pattern `.env*` also ignores `.env.example`; its owner needs to add `!.env.example`.
- `SM-3` Each service validates its configuration with a schema at startup and fails fast, naming the missing key but never printing values.
- `SM-4` `NEXT_PUBLIC_*` is public by definition.
- `SM-5` CI authenticates to cloud providers with OIDC short-lived credentials, not stored keys.
- `SM-6` GitHub environment secrets are scoped to the deployment environment. Workflows from forks receive none. `pull_request_target` is not used to build or run PR code.
- `SM-7` Secret scanning runs on every PR and on a schedule; enable GitHub push protection where the plan includes it.
- `SM-8` Each secret has an owner, purpose and rotation interval in an inventory that holds no values.

## Rotation

| Secret                                           | Proposed maximum age                |
| ------------------------------------------------ | ----------------------------------- |
| Database credentials                             | 90 days                             |
| Signing and encryption keys                      | 12 months, with overlapping key IDs |
| Third-party API keys                             | 12 months, or the provider's limit  |
| Anything exposed or held by a departing operator | Immediately                         |

## Exposed secret

1. Revoke and replace it first. Removing it from history does not make it safe.
2. Review access logs for use since exposure.
3. Open an incident ([incident response](incident-response.md)).
4. Clean history only if useful, coordinated with all contributors.

## Variable contract (to be confirmed by service owners)

`NODE_ENV`, `APP_ENV`, `DATABASE_URL` (runtime role), `DIRECT_URL` (migration role), `WORKER_DATABASE_URL` (worker role), `SESSION_SECRET` or signing key reference, `WEB_ORIGIN`, `API_URL`, `LOG_LEVEL`.
