-- A message with a project is that project's channel; it goes with the project.
ALTER TABLE messages
  ADD COLUMN project_id uuid,
  ADD CONSTRAINT ck_messages__one_audience
    CHECK (project_id IS NULL OR recipient_id IS NULL),
  ADD FOREIGN KEY (tenant_id, project_id)
    REFERENCES projects (tenant_id, id) ON DELETE CASCADE;

DROP INDEX ix_messages__team;
CREATE INDEX ix_messages__channel ON messages (tenant_id, project_id, seq)
  WHERE recipient_id IS NULL;
