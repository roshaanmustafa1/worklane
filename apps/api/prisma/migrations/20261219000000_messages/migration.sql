-- Workspace chat. A NULL recipient is the whole team's channel; otherwise the
-- message is private between sender and recipient (the API enforces that).
CREATE TABLE messages (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  seq bigint GENERATED ALWAYS AS IDENTITY,
  sender_id uuid NOT NULL,
  recipient_id uuid,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  created_at timestamptz(3) NOT NULL,
  CHECK (sender_id <> recipient_id)
);
CREATE INDEX ix_messages__team ON messages (tenant_id, seq) WHERE recipient_id IS NULL;
CREATE INDEX ix_messages__direct ON messages (tenant_id, sender_id, recipient_id, seq);

SELECT app.enable_tenant_rls('public.messages');
