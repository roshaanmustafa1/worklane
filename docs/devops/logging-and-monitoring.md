# Structured logging and monitoring

## Format

One JSON object per line to stdout. Collection and storage are the platform's job.

| Field                                                    | Notes                                             |
| -------------------------------------------------------- | ------------------------------------------------- |
| `timestamp`                                              | UTC, ISO 8601                                     |
| `level`                                                  | `fatal`, `error`, `warn`, `info`, `debug`         |
| `service`, `environment`, `version`                      | Version is the commit SHA                         |
| `requestId`, `traceId`, `spanId`                         | Propagated web to API to jobs (W3C Trace Context) |
| `tenantId`, `userId`                                     | Opaque IDs, when known                            |
| `event`                                                  | Stable name such as `auth.login.failed`           |
| `message`                                                | Human readable                                    |
| `http.method`, `http.route`, `http.status`, `durationMs` | Route template, not raw URL                       |
| `error.type`, `error.stack`                              | Server side only                                  |

Suggested libraries: Pino for NestJS; OpenTelemetry for traces and metrics (Next.js supports it through `instrumentation`).

## Rules

- `LG-1` Never log passwords, tokens, cookies, authorization headers, keys, reset links, request bodies by default, or file contents. Redaction is configured centrally and tested.
- `LG-2` Avoid personal data such as email and names; use IDs.
- `LG-3` Treat logged user input as data; structured fields prevent log injection.
- `LG-4` Audit events are a separate append-only stream ([list](../security/authn-authz-requirements.md)).
- `LG-5` `debug` is off in production.
- `LG-6` Proposed retention: application logs 30 days, security logs 12 months. Access is role-restricted.

## Health

Liveness checks the process only. Readiness checks required dependencies. Neither exposes versions or configuration publicly.

## Metrics

Rate, errors and duration per route; database connections, slow queries, replication lag, disk; queue depth and age; CPU, memory, restarts; backup age; certificate expiry. Do not use user IDs as metric labels.

## Service objectives (proposed)

API availability 99.9% monthly (about 43 minutes of downtime), latency per [budgets](../testing/performance-testing.md).

## Alerts

Every paging alert links a runbook and names an owner.

| Alert                                           | Level                     |
| ----------------------------------------------- | ------------------------- |
| Tenant context missing or RLS violation         | Page                      |
| Availability or error-budget burn               | Page                      |
| Failed or stale backup, disk over 85%           | Page                      |
| Spike in failed logins or authorization denials | Ticket, page if sustained |
| Queue backlog, certificate expiring in 14 days  | Ticket                    |

Also run an external uptime check and error tracking, with the same redaction rules and a data processing agreement.
