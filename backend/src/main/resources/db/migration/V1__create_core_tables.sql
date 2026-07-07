-- =============================================================================
-- V1__create_core_tables.sql
-- Exa E-Sports — core schema for FIFA tournament management.
--
-- Tables are created in dependency order so every FOREIGN KEY resolves:
--     tournament -> admin_user -> group_table -> player -> match -> goal
-- Computed columns on `player` (played, wins, ..., points, rank, status) are
-- cached values. They are NEVER written directly by application code; instead
-- StandingsService.recomputeAll() refreshes them from `match` + `goal`.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- tournament
-- -----------------------------------------------------------------------------
CREATE TABLE tournament (
    id                 bigserial PRIMARY KEY,
    name               varchar(255) NOT NULL,
    status             varchar(20)  NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT', 'ACTIVE', 'COMPLETED')),
    current_stage      varchar(30)  NOT NULL DEFAULT 'REGISTRATION'
        CHECK (current_stage IN ('REGISTRATION', 'GROUP_STAGE', 'KNOCKOUT', 'COMPLETED')),
    started_at         timestamptz,
    ended_at           timestamptz,
    champion_player_id bigint
);

-- Self/FK to player added after `player` exists (see end of file).

-- -----------------------------------------------------------------------------
-- admin_user
-- -----------------------------------------------------------------------------
CREATE TABLE admin_user (
    id            bigserial PRIMARY KEY,
    username      varchar(50)  NOT NULL UNIQUE,
    email         varchar(255) UNIQUE,
    password_hash varchar(255) NOT NULL,
    created_at    timestamptz  NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- group_table  (table name avoids the reserved word `group`)
-- -----------------------------------------------------------------------------
CREATE TABLE group_table (
    id            bigserial PRIMARY KEY,
    name          varchar(50) NOT NULL,
    tournament_id bigint      NOT NULL REFERENCES tournament(id),
    order_idx     int         NOT NULL DEFAULT 0,
    UNIQUE (tournament_id, name)
);

CREATE INDEX idx_group_table_tournament ON group_table (tournament_id);

-- -----------------------------------------------------------------------------
-- player
-- -----------------------------------------------------------------------------
CREATE TABLE player (
    id         bigserial PRIMARY KEY,
    name       varchar(100) NOT NULL,
    avatar_url varchar(500),
    group_id   bigint REFERENCES group_table(id),

    -- Cached standings columns. Defaults keep rows valid on insert; they are
    -- recomputed by StandingsService and should never be edited directly.
    played     int NOT NULL DEFAULT 0,
    wins       int          DEFAULT 0,
    draws      int          DEFAULT 0,
    losses     int          DEFAULT 0,
    gf         int          DEFAULT 0,  -- goals for
    ga         int          DEFAULT 0,  -- goals against
    gd         int          DEFAULT 0,  -- goal difference (gf - ga)
    points     int          DEFAULT 0,
    rank       int,                     -- 1-based within group; NULL pre-stage

    status     varchar(20) NOT NULL DEFAULT 'NONE'
        CHECK (status IN ('NONE', 'SAFE', 'IN_RACE', 'ELIMINATED')),

    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_player_group_id ON player (group_id);
CREATE INDEX idx_player_status   ON player (status);

-- -----------------------------------------------------------------------------
-- match  (knockout rounds are also stored here via stage)
-- -----------------------------------------------------------------------------
CREATE TABLE match (
    id            bigserial PRIMARY KEY,

    stage         varchar(20) NOT NULL
        CHECK (stage IN ('GROUP', 'QUARTERFINAL', 'SEMIFINAL', 'THIRD_PLACE', 'FINAL')),

    group_id      bigint REFERENCES group_table(id),

    player_a_id   bigint NOT NULL REFERENCES player(id),
    player_b_id   bigint NOT NULL REFERENCES player(id),

    score_a       int,
    score_b       int,

    winner_id     bigint REFERENCES player(id),

    status        varchar(20) NOT NULL DEFAULT 'UPCOMING'
        CHECK (status IN ('UPCOMING', 'LIVE', 'COMPLETED', 'CANCELLED')),

    scheduled_at  timestamptz,
    week          int,
    day           int,

    motm_player_id bigint REFERENCES player(id),
    notes          text,

    created_at     timestamptz DEFAULT now(),
    updated_at     timestamptz DEFAULT now(),

    -- A player cannot play themselves.
    CONSTRAINT chk_match_distinct_players CHECK (player_a_id <> player_b_id)
);

CREATE INDEX idx_match_stage_status   ON match (stage, status);
CREATE INDEX idx_match_group_id       ON match (group_id);
CREATE INDEX idx_match_scheduled_at   ON match (scheduled_at);
CREATE INDEX idx_match_week_day       ON match (week, day);
CREATE INDEX idx_match_player_a_id    ON match (player_a_id);
CREATE INDEX idx_match_player_b_id    ON match (player_b_id);
CREATE INDEX idx_match_winner_id      ON match (winner_id);

-- -----------------------------------------------------------------------------
-- goal
-- -----------------------------------------------------------------------------
CREATE TABLE goal (
    id         bigserial PRIMARY KEY,
    match_id   bigint NOT NULL REFERENCES match(id) ON DELETE CASCADE,
    player_id  bigint NOT NULL REFERENCES player(id),
    minute     int,
    own_goal   boolean DEFAULT false,
    created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_goal_match_id  ON goal (match_id);
CREATE INDEX idx_goal_player_id ON goal (player_id);

-- -----------------------------------------------------------------------------
-- Deferred FK: tournament.champion_player_id -> player(id)
-- Added now that `player` exists. Single-row pattern: only the winning player
-- of the FINAL is recorded here when tournament.status becomes COMPLETED.
-- -----------------------------------------------------------------------------
ALTER TABLE tournament
    ADD CONSTRAINT fk_tournament_champion
    FOREIGN KEY (champion_player_id) REFERENCES player(id);

-- -----------------------------------------------------------------------------
-- updated_at trigger for `match`
-- -----------------------------------------------------------------------------
-- Keeps updated_at honest when services bypass the explicit setter.
CREATE OR REPLACE FUNCTION trg_set_updated_at()
RETURNS trigger AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER match_set_updated_at
    BEFORE UPDATE ON match
    FOR EACH ROW
    EXECUTE FUNCTION trg_set_updated_at();
