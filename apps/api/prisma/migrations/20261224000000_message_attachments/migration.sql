-- One small file per message, stored with it and covered by the same row-level
-- security. All four columns are set together or not at all.
ALTER TABLE messages
  ADD COLUMN attachment_name text CHECK (char_length(attachment_name) <= 200),
  ADD COLUMN attachment_type text,
  ADD COLUMN attachment_size integer CHECK (attachment_size BETWEEN 1 AND 2097152),
  ADD COLUMN attachment_data bytea,
  ADD CONSTRAINT ck_messages__attachment CHECK (
    num_nulls(attachment_name, attachment_type, attachment_size, attachment_data)
      IN (0, 4)
  );
