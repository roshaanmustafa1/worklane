-- Convention checks. Run in CI against a freshly migrated database; ANY returned row is a failure.
--   psql -v ON_ERROR_STOP=1 -d "$DIRECT_URL" -f verify-conventions.sql
-- Tables that are deliberately global (no tenant_id) must be listed here and justified in
-- docs/database/02-multi-tenancy.md ("Global tables register").
WITH global_tables(name) AS (VALUES ('inbox_events'), ('users'), ('sessions'),
  ('accounts'), ('verifications'), ('organizations'), ('members'),
  ('invitations'), ('timers')),
tables AS (
  SELECT c.oid, c.relname, c.relrowsecurity, c.relforcerowsecurity
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND NOT c.relispartition
    AND c.relname <> '_prisma_migrations'
)
SELECT 'table without primary key' AS violation, t.relname::text AS object
FROM tables t
WHERE NOT EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conrelid = t.oid AND k.contype = 'p')
UNION ALL
SELECT 'table without tenant_id and not in global register', t.relname
FROM tables t
WHERE t.relname NOT IN (SELECT name FROM global_tables)
  AND NOT EXISTS (SELECT 1 FROM pg_attribute a WHERE a.attrelid = t.oid AND a.attname = 'tenant_id' AND NOT a.attisdropped)
UNION ALL
SELECT 'tenant table without ENABLE+FORCE row level security', t.relname
FROM tables t
WHERE EXISTS (SELECT 1 FROM pg_attribute a WHERE a.attrelid = t.oid AND a.attname = 'tenant_id' AND NOT a.attisdropped)
  AND NOT (t.relrowsecurity AND t.relforcerowsecurity)
UNION ALL
SELECT 'tenant table without tenant_isolation policy', t.relname
FROM tables t
WHERE EXISTS (SELECT 1 FROM pg_attribute a WHERE a.attrelid = t.oid AND a.attname = 'tenant_id' AND NOT a.attisdropped)
  AND NOT EXISTS (SELECT 1 FROM pg_policy p WHERE p.polrelid = t.oid AND p.polname = 'tenant_isolation')
UNION ALL
SELECT 'timestamp column without time zone', format('%s.%s', t.relname, a.attname)
FROM tables t JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum > 0 AND NOT a.attisdropped
WHERE a.atttypid = 'timestamp'::regtype
UNION ALL
SELECT 'foreign key without supporting index', format('%s (%s)', k.conrelid::regclass, k.conname)
FROM pg_constraint k JOIN tables t ON t.oid = k.conrelid
WHERE k.contype = 'f'
  AND NOT EXISTS (
    SELECT 1 FROM pg_index i
    WHERE i.indrelid = k.conrelid
      AND (string_to_array(i.indkey::text, ' ')::int2[])[1:array_length(k.conkey, 1)] @> k.conkey)
UNION ALL
SELECT 'runtime role is superuser or bypasses RLS', r.rolname::text
FROM pg_roles r
WHERE r.rolname LIKE 'trueteams\_%' AND (r.rolsuper OR r.rolbypassrls)
UNION ALL
SELECT 'runtime role owns objects or has DDL rights', r.rolname::text
FROM pg_roles r
WHERE r.rolname IN ('trueteams_app', 'trueteams_worker', 'trueteams_readonly')
  AND (has_schema_privilege(r.rolname, 'public', 'CREATE') OR has_schema_privilege(r.rolname, 'app', 'CREATE'));
