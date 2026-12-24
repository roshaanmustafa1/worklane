-- People on a task besides the primary assignee.
ALTER TABLE tasks
  ADD COLUMN co_assignee_ids uuid[] NOT NULL DEFAULT '{}';
