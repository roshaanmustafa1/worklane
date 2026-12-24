-- Small images and documents kept with a task.
CREATE TABLE task_attachments (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  seq bigint GENERATED ALWAYS AS IDENTITY,
  task_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  type text NOT NULL,
  size integer NOT NULL CHECK (size BETWEEN 1 AND 2097152),
  data bytea NOT NULL,
  created_at timestamptz(3) NOT NULL,
  FOREIGN KEY (tenant_id, task_id) REFERENCES tasks (tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX ix_task_attachments__task ON task_attachments (tenant_id, task_id);

SELECT app.enable_tenant_rls('public.task_attachments');
