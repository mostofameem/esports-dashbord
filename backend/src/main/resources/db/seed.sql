-- =============================================================================
-- seed.sql  — sample data for local development reset (NOT auto-run by Flyway)
-- =============================================================================
-- Usage:
--     psql "$DATABASE_URL" -f backend/src/main/resources/db/seed.sql
--
-- This file wipes match-related data and reseeds a clean, ready-to-play state:
--   - 1 tournament (status DRAFT, stage REGISTRATION)
--   - 4 groups (A, B, C, D)
--   - 5 players per group (20 total); players from PRD + invented names
--   - NO matches, NO goals  (use the fixture generator from the admin UI/API)
--
-- Idempotent: safe to re-run. Wrap in a transaction so a partial failure
-- leaves the DB unchanged.
--
-- WARNING: this truncates tables. Only run against your dev database.
-- =============================================================================

BEGIN;

-- Clean slate. CASCADE handles dependent rows. RESTART IDENTITY resets sequences.
TRUNCATE TABLE
    goal,
    match,
    player,
    group_table,
    tournament
RESTART IDENTITY CASCADE;

-- Leave any existing admin_user rows alone so the V2 seed stays valid; if you
-- want to wipe admins too, uncomment the next line.
-- TRUNCATE TABLE admin_user RESTART IDENTITY CASCADE;

-- -----------------------------------------------------------------------------
-- Tournament
-- -----------------------------------------------------------------------------
INSERT INTO tournament (id, name, status, current_stage)
VALUES (1, 'Exa E-Sports World Cup Fest', 'DRAFT', 'REGISTRATION');

-- -----------------------------------------------------------------------------
-- Groups A, B, C, D
-- -----------------------------------------------------------------------------
INSERT INTO group_table (id, name, tournament_id, order_idx) VALUES
    (1, 'A', 1, 0),
    (2, 'B', 1, 1),
    (3, 'C', 1, 2),
    (4, 'D', 1, 3);

-- -----------------------------------------------------------------------------
-- Players — 5 per group
-- -----------------------------------------------------------------------------
INSERT INTO player (id, name, group_id) VALUES
    -- Group A
    ( 1, 'Mostofa',  1),
    ( 2, 'Suman',    1),
    ( 3, 'Rifat',    1),
    ( 4, 'Mukitul',  1),
    ( 5, 'Chandra',  1),
    -- Group B
    ( 6, 'Tanvir',   2),
    ( 7, 'Nayeem',   2),
    ( 8, 'Sajid',    2),
    ( 9, 'Imran',    2),
    (10, 'Farhan',   2),
    -- Group C
    (11, 'Rakib',    3),
    (12, 'Shadhin',  3),
    (13, 'Polash',   3),
    (14, 'Jewel',    3),
    (15, 'Hasan',    3),
    -- Group D
    (16, 'Arif',     4),
    (17, 'Sabbir',   4),
    (18, 'Tareq',    4),
    (19, 'Mizan',    4),
    (20, ' Wahid',   4);

-- Tidy up: trim stray space on the last name (defensive).
UPDATE player SET name = btrim(name) WHERE name <> btrim(name);

-- Bump player sequence past the hardcoded ids so the app can insert more.
SELECT setval(
    pg_get_serial_sequence('player', 'id'),
    GREATEST((SELECT MAX(id) FROM player), 1)
);

COMMIT;
