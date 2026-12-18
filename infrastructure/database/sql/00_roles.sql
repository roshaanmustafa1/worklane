-- Worklane database roles (cluster level). Run once per cluster as a superuser/admin.
--   psql -v ON_ERROR_STOP=1 -v owner_password=... -v app_password=... \
--        -v worker_password=... -v readonly_password=... -f 00_roles.sql
-- Passwords are supplied by the secret manager; never commit them.
-- Roles are NOLOGIN-safe by default: a password is only set when the variable is provided.

DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['worklane_owner','worklane_app','worklane_worker','worklane_readonly'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('CREATE ROLE %I LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS INHERIT', r);
    ELSE
      EXECUTE format('ALTER ROLE %I NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS', r);
    END IF;
  END LOOP;
END $$;

ALTER ROLE worklane_owner    PASSWORD :'owner_password';
ALTER ROLE worklane_app      PASSWORD :'app_password';
ALTER ROLE worklane_worker   PASSWORD :'worker_password';
ALTER ROLE worklane_readonly PASSWORD :'readonly_password';

-- Safety timeouts live on the role so every pooled connection inherits them.
ALTER ROLE worklane_owner    SET lock_timeout = '5s';
ALTER ROLE worklane_owner    SET statement_timeout = '30min';
ALTER ROLE worklane_app      SET statement_timeout = '15s';
ALTER ROLE worklane_app      SET lock_timeout = '5s';
ALTER ROLE worklane_app      SET idle_in_transaction_session_timeout = '30s';
ALTER ROLE worklane_worker   SET statement_timeout = '60s';
ALTER ROLE worklane_worker   SET lock_timeout = '5s';
ALTER ROLE worklane_worker   SET idle_in_transaction_session_timeout = '60s';
ALTER ROLE worklane_readonly SET statement_timeout = '30s';
ALTER ROLE worklane_readonly SET default_transaction_read_only = on;
ALTER ROLE worklane_readonly SET idle_in_transaction_session_timeout = '30s';

-- Functions are executable by PUBLIC by default; require explicit grants for objects the owner creates.
ALTER DEFAULT PRIVILEGES FOR ROLE worklane_owner REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
