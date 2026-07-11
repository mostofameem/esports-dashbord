-- -----------------------------------------------------------------------------
-- Yellow / Red cards + Fair Play cached columns
-- -----------------------------------------------------------------------------
-- Per-match card counts are stored on `match` (A/B like score). They are
-- folded into `player.yellow_cards / red_cards / fair_play_points` by
-- StandingsService.recomputeAll() — same pattern as gf/ga/gd. Only group-
-- stage matches feed the cached player totals; knockout cards stay on the
-- match row for historical read.
--
-- Fair Play points = yellow_cards + 2 * red_cards (lower is better).

ALTER TABLE match
    ADD yellow_a int NOT NULL DEFAULT 0,
    ADD yellow_b int NOT NULL DEFAULT 0,
    ADD red_a   int NOT NULL DEFAULT 0,
    ADD red_b   int NOT NULL DEFAULT 0;

ALTER TABLE player
    ADD yellow_cards     int NOT NULL DEFAULT 0,
    ADD red_cards        int NOT NULL DEFAULT 0,
    ADD fair_play_points int NOT NULL DEFAULT 0;
