#!/bin/sh
# Restore-drill helper: restore a dump into a NEW scratch database and run the convention checks.
# Usage: ADMIN_URL=postgres://admin@host:5432/postgres SCRATCH_URL=postgres://admin@host:5432/scratch \
#        ./restore-verify.sh dump_file scratch_db_name
# The trueteams_* roles must already exist (sql/00_roles.sql): the dump restores owners and grants.
# Database-level grants are not in a dump; run sql/01_database_setup.sql before serving traffic.
# Refuses names containing "prod". Never point this at a production database.
set -eu
: "${ADMIN_URL:?}" "${SCRATCH_URL:?}"
dump="${1:?dump file}"; db="${2:?scratch db name}"
case "$db" in *prod*) echo "refusing: scratch name contains 'prod'" >&2; exit 2 ;; esac
here=$(dirname "$0")
psql "$ADMIN_URL" -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"$db\""
pg_restore --exit-on-error --dbname "$SCRATCH_URL" "$dump"
out=$(psql -At -v ON_ERROR_STOP=1 "$SCRATCH_URL" -f "$here/verify-conventions.sql")
if [ -n "$out" ]; then
  printf 'convention violations:\n%s\n' "$out" >&2
  exit 1
fi
echo "restore verified in $db; remove the scratch database when finished"
