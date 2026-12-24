-- A project's own board columns, after the four every project has.
ALTER TABLE projects ADD COLUMN lists text[] NOT NULL DEFAULT '{}';
