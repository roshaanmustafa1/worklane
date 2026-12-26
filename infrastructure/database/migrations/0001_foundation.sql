-- TrueTeams foundation migration (infrastructure only: no business entities).
--
-- Install: copy into the Prisma migrations folder owned by the backend/monorepo agent as
--   <prisma-dir>/migrations/<timestamp>_foundation/migration.sql
-- (see docs/database/09-nestjs-integration.md). Runs as trueteams_owner. Requires the roles from
-- sql/00_roles.sql and the `app` schema from sql/01_database_setup.sql. Target: PostgreSQL 16+.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'trueteams_app')
     OR NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'app') THEN
    RAISE EXCEPTION 'Run infrastructure/database/sql/00_roles.sql and 01_database_setup.sql before this migration';
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------

-- UUIDv7 (time-ordered). On PostgreSQL 18+ this may be replaced by the native uuidv7().
CREATE OR REPLACE FUNCTION app.uuid_v7() RETURNS uuid
LANGUAGE sql VOLATILE PARALLEL SAFE AS $$
  SELECT encode(
    set_bit(set_bit(
      overlay(uuid_send(gen_random_uuid())
              placing substring(int8send((extract(epoch FROM clock_timestamp()) * 1000)::bigint) FROM 3)
              FROM 1 FOR 6),
      52, 1), 53, 1),
    'hex')::uuid
$$;

-- Tenant context set per transaction by the application: SELECT set_config('app.tenant_id', $1, true).
-- Unset or empty -> NULL -> every tenant policy evaluates to NULL -> no rows (fail closed).
-- A malformed value raises an error, which is also fail closed.
CREATE OR REPLACE FUNCTION app.current_tenant_id() RETURNS uuid
LANGUAGE sql STABLE PARALLEL SAFE AS $$
  SELECT NULLIF(current_setting('app.tenant_id', true), '')::uuid
$$;

CREATE OR REPLACE FUNCTION app.set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

-- Optimistic-concurrency counter: every UPDATE bumps `version`, regardless of what the client sent.
CREATE OR REPLACE FUNCTION app.bump_version() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.version := OLD.version + 1;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION app.forbid_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% on % is not allowed (append-only table)', TG_OP, TG_TABLE_NAME
    USING ERRCODE = '42501';
END $$;

-- Standard tenant isolation: ENABLE + FORCE RLS and one policy. Call from every tenant-owned table's migration.
CREATE OR REPLACE FUNCTION app.enable_tenant_rls(tbl regclass) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', tbl);
  EXECUTE format('ALTER TABLE %s FORCE ROW LEVEL SECURITY', tbl);
  EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %s', tbl);
  EXECUTE format(
    'CREATE POLICY tenant_isolation ON %s USING (tenant_id = app.current_tenant_id()) WITH CHECK (tenant_id = app.current_tenant_id())',
    tbl);
END $$;

-- Standard triggers: updated_at always; version bump when the table has optimistic locking.
CREATE OR REPLACE FUNCTION app.enable_standard_triggers(tbl regclass, versioned boolean DEFAULT false) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE rel text := (SELECT relname FROM pg_class WHERE oid = tbl);
BEGIN
  EXECUTE format('DROP TRIGGER IF EXISTS %I ON %s', 'trg_' || rel || '_set_updated_at', tbl);
  EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()',
                 'trg_' || rel || '_set_updated_at', tbl);
  IF versioned THEN
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON %s', 'trg_' || rel || '_bump_version', tbl);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION app.bump_version()',
                   'trg_' || rel || '_bump_version', tbl);
  END IF;
END $$;

-- Runtime roles may call only the functions they need at query time. DDL helpers stay owner-only.
GRANT EXECUTE ON FUNCTION app.uuid_v7(), app.current_tenant_id()
  TO trueteams_app, trueteams_worker, trueteams_readonly;

-- The migration bookkeeping table must never be reachable by runtime roles.
DO $$
BEGIN
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    REVOKE ALL ON public._prisma_migrations FROM trueteams_app, trueteams_worker, trueteams_readonly;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Transactional outbox
-- ---------------------------------------------------------------------------
-- tenant_id intentionally has no FK: events/audit must survive tenant hard-deletion and the
-- tenants table is a business entity defined later.
CREATE TABLE public.outbox_events (
  id             uuid        NOT NULL DEFAULT app.uuid_v7(),
  seq            bigint      GENERATED ALWAYS AS IDENTITY,
  tenant_id      uuid        NOT NULL,
  aggregate_type text        NOT NULL,
  aggregate_id   uuid        NOT NULL,
  event_type     text        NOT NULL,
  event_version  smallint    NOT NULL DEFAULT 1,
  payload        jsonb       NOT NULL,
  headers        jsonb       NOT NULL DEFAULT '{}'::jsonb,
  dedupe_key     text,
  status         text        NOT NULL DEFAULT 'pending',
  attempts       integer     NOT NULL DEFAULT 0,
  available_at   timestamptz NOT NULL DEFAULT now(),
  locked_by      text,
  locked_until   timestamptz,
  last_error     text,
  occurred_at    timestamptz NOT NULL DEFAULT now(),
  published_at   timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT pk_outbox_events PRIMARY KEY (id),
  CONSTRAINT ck_outbox_events_status CHECK (status IN ('pending', 'processing', 'published', 'dead')),
  CONSTRAINT ck_outbox_events_attempts CHECK (attempts >= 0),
  CONSTRAINT ck_outbox_events_payload_object CHECK (jsonb_typeof(payload) = 'object')
);

-- Relay scan: only unfinished rows are indexed, so the index stays tiny while published rows await cleanup.
CREATE INDEX ix_outbox_events__relay ON public.outbox_events (available_at, seq)
  WHERE status IN ('pending', 'processing');
-- Cleanup of published rows by age.
CREATE INDEX ix_outbox_events__published_at ON public.outbox_events (published_at)
  WHERE status = 'published';
CREATE INDEX ix_outbox_events__aggregate ON public.outbox_events (tenant_id, aggregate_type, aggregate_id, seq);
CREATE UNIQUE INDEX uq_outbox_events__tenant_dedupe ON public.outbox_events (tenant_id, dedupe_key)
  WHERE dedupe_key IS NOT NULL;

SELECT app.enable_tenant_rls('public.outbox_events');
-- The relay is cross-tenant by design but is NOT a bypass role: it gets an explicit policy on this table only.
CREATE POLICY relay_all ON public.outbox_events TO trueteams_worker USING (true) WITH CHECK (true);

REVOKE ALL ON public.outbox_events FROM PUBLIC, trueteams_app, trueteams_worker, trueteams_readonly;
GRANT SELECT, INSERT ON public.outbox_events TO trueteams_app;          -- append in the business transaction
GRANT SELECT, UPDATE, DELETE ON public.outbox_events TO trueteams_worker; -- relay + retention

-- Consumer-side idempotency (global, not tenant data; worker only).
CREATE TABLE public.inbox_events (
  consumer     text        NOT NULL,
  event_id     uuid        NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT pk_inbox_events PRIMARY KEY (consumer, event_id)
);
CREATE INDEX ix_inbox_events__processed_at ON public.inbox_events (processed_at);
REVOKE ALL ON public.inbox_events FROM PUBLIC, trueteams_app, trueteams_worker, trueteams_readonly;
GRANT SELECT, INSERT, DELETE ON public.inbox_events TO trueteams_worker;

-- ---------------------------------------------------------------------------
-- Audit log (append-only, monthly range partitions)
-- ---------------------------------------------------------------------------
CREATE TABLE public.audit_log (
  id          uuid        NOT NULL DEFAULT app.uuid_v7(),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  tenant_id   uuid        NOT NULL,
  actor_type  text        NOT NULL,
  actor_id    uuid,
  action      text        NOT NULL,
  entity_type text        NOT NULL,
  entity_id   uuid,
  request_id  text,
  ip          inet,
  user_agent  text,
  changes     jsonb,
  metadata    jsonb       NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT pk_audit_log PRIMARY KEY (id, occurred_at),
  CONSTRAINT ck_audit_log_actor_type CHECK (actor_type IN ('user', 'system', 'api_key', 'support'))
) PARTITION BY RANGE (occurred_at);

CREATE INDEX ix_audit_log__tenant_time ON public.audit_log (tenant_id, occurred_at DESC);
CREATE INDEX ix_audit_log__entity ON public.audit_log (tenant_id, entity_type, entity_id, occurred_at DESC);

CREATE TRIGGER trg_audit_log_append_only BEFORE UPDATE OR DELETE ON public.audit_log
  FOR EACH ROW EXECUTE FUNCTION app.forbid_mutation();
CREATE TRIGGER trg_audit_log_no_truncate BEFORE TRUNCATE ON public.audit_log
  FOR EACH STATEMENT EXECUTE FUNCTION app.forbid_mutation();

SELECT app.enable_tenant_rls('public.audit_log');
REVOKE ALL ON public.audit_log FROM PUBLIC, trueteams_app, trueteams_worker, trueteams_readonly;
GRANT SELECT, INSERT ON public.audit_log TO trueteams_app;
GRANT SELECT ON public.audit_log TO trueteams_readonly;

-- Partition maintenance. Run monthly (and at deploy) as the owner role so partitions always exist ahead of time.
-- Child tables get NO runtime privileges: access must go through the parent so RLS applies.
CREATE OR REPLACE FUNCTION app.ensure_audit_log_partitions(months_ahead integer DEFAULT 3) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
  start_month date := date_trunc('month', now() AT TIME ZONE 'UTC')::date;
  m date;
  part text;
BEGIN
  FOR i IN 0..months_ahead LOOP
    m := (start_month + make_interval(months => i))::date;
    part := format('audit_log_y%sm%s', to_char(m, 'YYYY'), to_char(m, 'MM'));
    EXECUTE format(
      'CREATE TABLE IF NOT EXISTS public.%I PARTITION OF public.audit_log FOR VALUES FROM (%L) TO (%L)',
      part,
      (m::timestamp AT TIME ZONE 'UTC'),
      ((m + interval '1 month')::timestamp AT TIME ZONE 'UTC'));
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, trueteams_app, trueteams_worker, trueteams_readonly', part);
  END LOOP;
END $$;

CREATE TABLE public.audit_log_default PARTITION OF public.audit_log DEFAULT;
REVOKE ALL ON public.audit_log_default FROM PUBLIC, trueteams_app, trueteams_worker, trueteams_readonly;

SELECT app.ensure_audit_log_partitions(3);
