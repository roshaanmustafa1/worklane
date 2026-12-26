-- Who made each of a project's own lists, keyed by list name.
ALTER TABLE projects ADD COLUMN list_owners jsonb NOT NULL DEFAULT '{}';

-- Cards sit in a project's own lists too, which the first rule refused.
ALTER TABLE tasks DROP CONSTRAINT tasks_stage_check;
ALTER TABLE tasks ADD CONSTRAINT tasks_stage_check
  CHECK (char_length(stage) BETWEEN 1 AND 40);
