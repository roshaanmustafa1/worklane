#!/bin/sh
# Docker entrypoint hook (local development only). Runs once on first container start.
# Expects the *_PASSWORD variables from infrastructure/database/.env.
set -eu
: "${WORKLANE_OWNER_PASSWORD:?}" "${WORKLANE_APP_PASSWORD:?}" "${WORKLANE_WORKER_PASSWORD:?}" "${WORKLANE_READONLY_PASSWORD:?}"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
  -v owner_password="$WORKLANE_OWNER_PASSWORD" -v app_password="$WORKLANE_APP_PASSWORD" \
  -v worker_password="$WORKLANE_WORKER_PASSWORD" -v readonly_password="$WORKLANE_READONLY_PASSWORD" \
  -f /sql/00_roles.sql

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v dbname="$POSTGRES_DB" -f /sql/01_database_setup.sql
