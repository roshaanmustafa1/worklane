# infrastructure/database

Database assets for TrueTeams. Architecture and rationale: [`docs/database/`](../../docs/database/README.md).

| Path                                             | Purpose                                                                                                                                      |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `sql/00_roles.sql`                               | Cluster roles (`trueteams_owner/app/worker/readonly`), timeouts, default function privileges. Passwords via psql variables                    |
| `sql/01_database_setup.sql`                      | Per-database grants, `app` schema, default table privileges                                                                                  |
| `migrations/0001_foundation.sql`                 | Helper functions (uuid v7, tenant context, triggers, RLS helper), outbox, inbox, partitioned audit log. To become the first Prisma migration |
| `scripts/verify-conventions.sql`                 | CI convention checks; any returned row = failure                                                                                             |
| `scripts/backup-logical.sh`, `restore-verify.sh` | Logical dump and restore-drill helpers                                                                                                       |
| `pgbouncer/pgbouncer.ini`                        | Reference transaction-pooling settings                                                                                                       |
| `prisma/foundation.reference.prisma`             | Reference Prisma mapping of foundation tables (not a build input)                                                                            |
| `docker-compose.yml`, `init/`, `.env.example`    | Local development PostgreSQL 17                                                                                                              |

## Local setup

1. `cp .env.example .env` and replace every `change-me-*` value (the file is git-ignored).
2. From this directory: `docker compose --env-file .env up -d` — first start runs `init/00-bootstrap.sh` (roles + database setup).
3. Apply the foundation migration as the owner role (until Prisma is wired in):
   `psql "postgresql://trueteams_owner:<owner password>@127.0.0.1:5432/trueteams" -v ON_ERROR_STOP=1 -f migrations/0001_foundation.sql`
4. Verify conventions (must print no rows):
   `psql -At "postgresql://trueteams_owner:<owner password>@127.0.0.1:5432/trueteams" -f scripts/verify-conventions.sql`
5. Application URL: `postgresql://trueteams_app:<app password>@127.0.0.1:5432/trueteams`.

Without Docker, run `00_roles.sql` (`-v owner_password=… -v app_password=… -v worker_password=… -v readonly_password=…`) and `01_database_setup.sql` (`-v dbname=trueteams`) as a superuser against any PostgreSQL 16+.

## Status of validation

The SQL was executed and behaviour-tested on a real PostgreSQL engine (PGlite/WASM). Docker Compose, the shell bootstrap/backup scripts, `pgbouncer.ini` and `psql` meta-command handling (`:'var'` substitution was simulated) were **not** run: no Docker/psql/PostgreSQL client on the authoring machine. Shell scripts passed `sh -n` syntax checks only. Treat these as unvalidated until run once.
