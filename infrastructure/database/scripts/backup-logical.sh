#!/bin/sh
# Logical backup (schema safety net / migration rehearsal). NOT a substitute for PITR (docs/database/08).
# Usage: DIRECT_URL=postgres://... ./backup-logical.sh /path/to/outdir
set -eu
: "${DIRECT_URL:?DIRECT_URL (owner or backup role, direct connection) is required}"
out="${1:?output directory required}"
ts=$(date -u +%Y%m%dT%H%M%SZ)
umask 077
mkdir -p "$out"
pg_dump --format=custom --no-owner --no-privileges --dbname "$DIRECT_URL" --file "$out/worklane_$ts.dump"
echo "wrote $out/worklane_$ts.dump (encrypt and ship off-host before relying on it)"
