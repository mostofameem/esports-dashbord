# Database Schema

Exa E-Sports uses PostgreSQL with six core tables managed by Flyway migrations.
All computed standings columns (`played`, `wins`, `gf`, `gd`, `points`, `rank`,
`status`) are **caches** — the source of truth is `match` + `goal`. After every
result, `StandingsService.recomputeAll()` overwrites them.

## Migrations

| File | Purpose |
|------|---------|
| `backend/src/main/resources/db/migration/V1__create_core_tables.sql` | All six tables, indexes, CHECK constraints, FKs, `updated_at` trigger |
| `backend/src/main/resources/db/migration/V2__seed_admin.sql` | Default admin user (`admin` / `admin123`) |
| `backend/src/main/resources/db/seed.sql` | Manual dev-only reset: 1 tournament, 4 groups, 20 players. **Not** run by Flyway. |

Flyway runs `V1` and `V2` automatically on backend startup
(`spring.flyway.enabled=true`). `seed.sql` is for `psql -f` during local
development when you want a clean slate.

## ERD (ASCII)

```
                    +--------------------------+
                    |        tournament        |
                    +--------------------------+
                    | id              PK (big) |
                    | name              (255)  |
                    | status   <<DRAFT|ACTIVE  |
                    |           |COMPLETED>>   |
                    | current_stage <<REG      |
                    |   |GROUP_STAGE|KNOCKOUT  |
                    |   |COMPLETED>>           |
                    | started_at       (tz)    |
                    | ended_at         (tz)    |
                    | champion_player_id FK----+--+
                    +--------------------------+  |
                              | 1                 |
                              |                   |
                              v many              |
                    +--------------------------+  |
                    |        group_table       |  |
                    +--------------------------+  |
                    | id              PK (big) |  |
                    | name              (50)   |  |
                    | tournament_id FK --------+  | (tournament.id)
                    | order_idx          int   |  |
                    | UNIQUE (tournament_id,   |  |
                    |        name)             |  |
                    +--------------------------+  |
                              | 1                 |
                              v many              |
+<-------------------+ +---------------------+    |
|        +----------+ | |       player        |    |
|        |  goal    | | +---------------------+    |
|        +----------+ | | id         PK (big) | <--+ (champion_player_id)
|        | id    PK | | | name         (100)  |    |
| match_id FK->match| | | avatar_url   (500)  |    |
| player_id FK->player| | group_id    FK -----+   (group_table.id)
| minute     int    | | | played           int|    |
| own_goal  bool    | | | wins / draws      int|    |
| created_at (tz)   | | | losses / gf / ga int |    |
+--------+----------+ | | gd / points      int |    |
         |            | | rank             int |    |
         |            | | status  <<NONE|SAFE|    |
         |            | |   |IN_RACE|ELIMINATED>> |
         |            | | created_at   (tz)   |    |
         |            | +---------------------+    |
         |            +------^---^---^---^---------+
         |                    |   |   |   |
         |        +-----------+   |   |   +-----------+
         |        |     +---------+   +---------+     |
         v many   v     v                       v     v
   +--------------------------+
   |          match           |
   +--------------------------+
   | id              PK (big) |
   | stage <<GROUP|QF|SF|     |
   |        THIRD_PLACE|FINAL>>
   | group_id FK -----+ (nullable; NULL for knockout)
   | player_a_id FK --+        +---- self-check: a <> b
   | player_b_id FK --+        |
   | score_a / score_b int     |
   | winner_id   FK (nullable; NULL until COMPLETED)
   | status <<UPCOMING|LIVE|
   |         COMPLETED|CANCELLED>>
   | scheduled_at      (tz)    |
   | week / day          int   |
   | motm_player_id FK (nullable)
   | notes              text   |
   | created_at / updated_at (tz)
   +--------------------------+

FK edges:
  group_table.tournament_id   -> tournament.id
  player.group_id             -> group_table.id
  match.group_id              -> group_table.id   (NULL for knockout)
  match.player_a_id           -> player.id
  match.player_b_id           -> player.id
  match.winner_id             -> player.id        (NULL until completed)
  match.motm_player_id        -> player.id        (NULL until MOTM chosen)
  goal.match_id               -> match.id         (ON DELETE CASCADE)
  goal.player_id              -> player.id
  tournament.champion_player_id -> player.id      (NULL until COMPLETED)
```

## Tables in detail

### tournament
One row represents the active tournament (single-active pattern). Lifecycle:
`DRAFT` → (start) → `ACTIVE` → (complete FINAL) → `COMPLETED`.
`current_stage` tracks `REGISTRATION` → `GROUP_STAGE` → `KNOCKOUT` → `COMPLETED`.
`champion_player_id` is filled only when status flips to `COMPLETED`.

### admin_user
Admin login credentials. `password_hash` is BCrypt. `email` is optional and
unique when present.

### group_table
Renamed from the reserved word `group`. Four rows by default (A, B, C, D) but
the schema supports any count. `(tournament_id, name)` is unique — no two groups
with the same letter in one tournament. `order_idx` drives display order.

### player
Carries identity (`name`, `avatar_url`, `group_id`) plus cached standings
columns. `rank` is 1-based within the player's group; NULL before the group
stage begins. `status` is the qualification cache: `NONE` until the simulator
runs, then `SAFE` / `IN_RACE` / `ELIMINATED`.

### match
One row per scheduled game, group **or** knockout. Knockout rounds reuse this
table via `stage` (`QUARTERFINAL`, `SEMIFINAL`, `THIRD_PLACE`, `FINAL`); for
those rows `group_id` is NULL and `player_a_id` / `player_b_id` may be NULL
until the bracket generator fills them in. `week` / `day` power the
week-and-day grouping on the fixtures page. `motm_player_id` and `notes` are
filled at result-entry time.

CHECK constraint `player_a_id <> player_b_id` prevents self-matches at the DB
layer; the application layer also enforces same-group for `GROUP` matches.

### goal
One row per goal scored. `match_id` cascades on delete so removing a match
cleans its goals. `own_goal` flags own-goals (still attributed to the listed
`player_id` for goal-against purposes). `minute` is the in-game minute.

## Indexes

Hot paths covered (defined in `V1__create_core_tables.sql`):

| Index | Why |
|-------|-----|
| `match(stage, status)` | Knockout + fixtures pages filter by stage and upcoming/live |
| `match(group_id)` | Group page lists its matches |
| `match(scheduled_at)` | "Next match" dashboard query |
| `match(week, day)` | Fixtures page grouping |
| `match(player_a_id)`, `match(player_b_id)`, `match(winner_id)` | Player recent-form + stats queries |
| `goal(match_id)` | Match detail page goal list |
| `goal(player_id)` | Top-scorer aggregation |
| `player(group_id)` | Group standings |
| `player(status)` | Filter by qualification status |
| `group_table(tournament_id)` | Tournament's groups |

Unique indexes back the natural keys:
- `admin_user.username`, `admin_user.email`
- `group_table(tournament_id, name)`

## Enum-style CHECK constraints

| Column | Allowed values |
|--------|----------------|
| `tournament.status` | `DRAFT`, `ACTIVE`, `COMPLETED` |
| `tournament.current_stage` | `REGISTRATION`, `GROUP_STAGE`, `KNOCKOUT`, `COMPLETED` |
| `match.stage` | `GROUP`, `QUARTERFINAL`, `SEMIFINAL`, `THIRD_PLACE`, `FINAL` |
| `match.status` | `UPCOMING`, `LIVE`, `COMPLETED`, `CANCELLED` |
| `player.status` | `NONE`, `SAFE`, `IN_RACE`, `ELIMINATED` |

These mirror the Java enums (`TournamentStatus`, `Stage`, `MatchStatus`,
`PlayerStatus`) added in Wave 2.

## Notes for application code

- **Never write to cached columns directly.** All mutations that affect
  standings go through `ResultService.submitResult`, which in one transaction
  saves the match + goals, then calls `StandingsService.recomputeAll()` (and
  `KnockoutService.onKnockoutMatchCompleted` for knockout matches).
- **`updated_at` is auto-maintained** by a BEFORE UPDATE trigger on `match`, so
  services don't have to set it explicitly — but they may if they want a fresh
  value mid-transaction.
- **JPA entities must mirror this schema** (Hibernate `validate` mode). Don't
  let Hibernate auto-generate DDL.
