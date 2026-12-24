-- One row per person and conversation: how far they have read and whether they
-- are typing. The row with an empty chat holds when they were last active.
CREATE TABLE chat_states (
  tenant_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  user_id uuid NOT NULL,
  chat text NOT NULL,
  seen_at timestamptz(3),
  typing_at timestamptz(3),
  PRIMARY KEY (tenant_id, user_id, chat)
);
CREATE INDEX ix_chat_states__chat ON chat_states (tenant_id, chat);

SELECT app.enable_tenant_rls('public.chat_states');
