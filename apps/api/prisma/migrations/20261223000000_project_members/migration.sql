-- The people put on a project. Grants no access; it decides who is listed.
ALTER TABLE projects
  ADD COLUMN member_ids uuid[] NOT NULL DEFAULT '{}';
