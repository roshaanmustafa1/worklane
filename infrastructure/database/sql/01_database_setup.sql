-- Per-database setup. Run as superuser/admin connected to the target database:
--   psql -v ON_ERROR_STOP=1 -v dbname=trueteams -d trueteams -f 01_database_setup.sql
-- Idempotent.

REVOKE ALL ON DATABASE :"dbname" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"dbname" TO trueteams_owner, trueteams_app, trueteams_worker, trueteams_readonly;
ALTER DATABASE :"dbname" OWNER TO trueteams_owner;

ALTER SCHEMA public OWNER TO trueteams_owner;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO trueteams_app, trueteams_worker, trueteams_readonly;

-- `app` holds database helper functions (tenant context, uuid, triggers). Prisma never manages it.
CREATE SCHEMA IF NOT EXISTS app AUTHORIZATION trueteams_owner;
REVOKE ALL ON SCHEMA app FROM PUBLIC;
GRANT USAGE ON SCHEMA app TO trueteams_app, trueteams_worker, trueteams_readonly;

-- Default privileges are database-scoped; run this while connected to the application database.
ALTER DEFAULT PRIVILEGES FOR ROLE trueteams_owner REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- Objects created later by the migration role. Sensitive tables (outbox, audit) tighten these in their migration.
ALTER DEFAULT PRIVILEGES FOR ROLE trueteams_owner IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO trueteams_app;
ALTER DEFAULT PRIVILEGES FOR ROLE trueteams_owner IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO trueteams_app;
ALTER DEFAULT PRIVILEGES FOR ROLE trueteams_owner IN SCHEMA public
  GRANT SELECT ON TABLES TO trueteams_readonly;
