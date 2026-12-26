-- What a change moved from and to. Older entries stay empty.
ALTER TABLE activities
  ADD COLUMN from_stage text,
  ADD COLUMN to_stage text,
  ADD COLUMN from_due date,
  ADD COLUMN to_due date;
