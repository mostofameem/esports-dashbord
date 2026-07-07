-- -----------------------------------------------------------------------------
-- Drop NOT NULL on match.player_a_id / player_b_id
-- -----------------------------------------------------------------------------
-- Knockout placeholder matches (SF / FINAL / THIRD_PLACE) are pre-created with
-- unknown players and filled in when the previous round completes. The
-- original V1 schema marked these columns NOT NULL, which blocked
-- KnockoutService.createMatch(... null, null) with a DataIntegrityViolation.
-- KnockoutService already null-checks these (e.g. getPlayerAId() == null at
-- the SF/FINAL advancement step), so the design intent has always been
-- nullable — this migration brings the schema in line.

ALTER TABLE match ALTER COLUMN player_a_id DROP NOT NULL;
ALTER TABLE match ALTER COLUMN player_b_id DROP NOT NULL;
