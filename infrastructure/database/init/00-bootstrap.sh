#!/bin/sh
# Docker entrypoint hook (local development only). Runs once on first container start.
# Expects the *_PASSWORD variables from infrastructure/database/.env.
set -eu
: "${TRUETEAMS_OWNER_PASSWORD:?}" "${TRUETEAMS_APP_PASSWORD:?}" "${TRUETEAMS_WORKER_PASSWORD:?}" "${TRUETEAMS_READONLY_PASSWORD:?}"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
  -v owner_password="$TRUETEAMS_OWNER_PASSWORD" -v app_password="$TRUETEAMS_APP_PASSWORD" \
  -v worker_password="$TRUETEAMS_WORKER_PASSWORD" -v readonly_password="$TRUETEAMS_READONLY_PASSWORD" \
  -f /sql/00_roles.sql

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v dbname="$POSTGRES_DB" -f /sql/01_database_setup.sql
