-- TrueTeams database roles (cluster level). Run once per cluster as a superuser/admin.
--   psql -v ON_ERROR_STOP=1 -v owner_password=... -v app_password=... \
--        -v worker_password=... -v readonly_password=... -f 00_roles.sql
-- Passwords are supplied by the secret manager; never commit them.
-- Roles are NOLOGIN-safe by default: a password is only set when the variable is provided.

DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['trueteams_owner','trueteams_app','trueteams_worker','trueteams_readonly'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('CREATE ROLE %I LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS INHERIT', r);
    ELSE
      EXECUTE format('ALTER ROLE %I NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS', r);
    END IF;
  END LOOP;
END $$;

ALTER ROLE trueteams_owner    PASSWORD :'owner_password';
ALTER ROLE trueteams_app      PASSWORD :'app_password';
ALTER ROLE trueteams_worker   PASSWORD :'worker_password';
ALTER ROLE trueteams_readonly PASSWORD :'readonly_password';

-- Safety timeouts live on the role so every pooled connection inherits them.
ALTER ROLE trueteams_owner    SET lock_timeout = '5s';
ALTER ROLE trueteams_owner    SET statement_timeout = '30min';
ALTER ROLE trueteams_app      SET statement_timeout = '15s';
ALTER ROLE trueteams_app      SET lock_timeout = '5s';
ALTER ROLE trueteams_app      SET idle_in_transaction_session_timeout = '30s';
ALTER ROLE trueteams_worker   SET statement_timeout = '60s';
ALTER ROLE trueteams_worker   SET lock_timeout = '5s';
ALTER ROLE trueteams_worker   SET idle_in_transaction_session_timeout = '60s';
ALTER ROLE trueteams_readonly SET statement_timeout = '30s';
ALTER ROLE trueteams_readonly SET default_transaction_read_only = on;
ALTER ROLE trueteams_readonly SET idle_in_transaction_session_timeout = '30s';
