#!/bin/sh
# Logical backup (schema safety net / migration rehearsal). NOT a substitute for PITR (docs/database/08).
# Usage: BACKUP_URL=postgres://... ./backup-logical.sh /path/to/outdir
# Tables force row-level security, so the role must be a superuser or have BYPASSRLS.
# trueteams_owner is neither: pg_dump stops at the first tenant table.
set -eu
: "${BACKUP_URL:?BACKUP_URL (superuser or BYPASSRLS backup role, direct connection) is required}"
out="${1:?output directory required}"
ts=$(date -u +%Y%m%dT%H%M%SZ)
umask 077
mkdir -p "$out"
file="$out/trueteams_$ts.dump"
# Only a finished dump gets the .dump name; a failed run leaves a .partial file.
pg_dump --format=custom --dbname "$BACKUP_URL" --file "$file.partial"
mv "$file.partial" "$file"
echo "wrote $file (encrypt and ship off-host before relying on it)"
