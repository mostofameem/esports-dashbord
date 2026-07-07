-- Adds an admin-controlled display order column to `match`.
--
-- `display_order` lets the admin drag rows to a custom position in the
-- /admin/fixtures table. Public surfaces (Fixtures.tsx, Dashboard next-match,
-- Knockout) continue to sort by scheduledAt and are unaffected.
--
-- Backfill: seed with `id` so initial order matches insertion order. Rows
-- created after this migration default to 0 and are assigned a sane value
-- by the creating service (FixtureService, etc.).
ALTER TABLE match ADD COLUMN display_order int NOT NULL DEFAULT 0;
UPDATE match SET display_order = id WHERE display_order = 0;
CREATE INDEX idx_match_stage_display_order ON match (stage, display_order);
