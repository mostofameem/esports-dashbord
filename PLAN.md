# Exa E-Sports Tournament — Implementation Plan

> FIFA tournament management system. Java + Spring Boot backend, PostgreSQL database, React + Vite + TypeScript frontend.
>
> This plan is derived from `prd.md` and `fixture.jpeg`. Tasks are broken into ~44 individually-executable units so multiple AI agents can work in parallel within each wave.

---

## Table of Contents

1. Architecture Overview
2. Key Design Decisions
3. Tech Stack
4. Project Layout
5. Database Schema (summary)
6. Task Waves (parallel execution strategy)
7. Full Task List
8. Critical Path
9. Notes for AI Agents

---

## 1. Architecture Overview

**Backend (Java 21 + Spring Boot 3)** — `/backend`
- Layered: controller → service → repository → entity
- Flyway migrations, JWT auth, Cloudinary uploads
- Business-logic services for every auto-calculation (standings, qualification, knockout, top scorers, statistics)
- All mutations that affect standings flow through a single transactional `ResultService`

**Frontend (React 18 + Vite + TypeScript)** — `/frontend`
- Tailwind + shadcn/ui, dark navy theme matching `fixture.jpeg`
- TanStack Query for server state, Framer Motion for animations
- Public pages + admin panel behind JWT auth

**Database (PostgreSQL)**
- Tables: `tournament`, `admin_user`, `group_table`, `player`, `match`, `goal`
- Single-row pattern for active `tournament`

**Dev / Deploy**
- Local dev via Docker Compose (postgres + pgadmin)
- Backend on Railway/Render, Frontend on Vercel, DB on Neon

---

## 2. Key Design Decisions

1. **Single active tournament** — `tournament` has one row with `status='ACTIVE'`; simplifies all queries.
2. **Computed fields are stored + recomputed** — `played/wins/gf/gd/points/rank/status` live on `player` but are never edited directly. Source of truth = `match` + `goal`. After every result, `StandingsService.recomputeAll()` refreshes them.
3. **Qualification status is computed, not stored as truth** — `SAFE / IN_RACE / ELIMINATED` is derived from current standings + remaining matches. Persisted on `player` only as a cache.
4. **Result submission is transactional** — `ResultService.submitResult` does, in one DB transaction: save match → save goals → recompute both players' stats → refresh standings ranks/status → refresh top scorers → if knockout, advance bracket.
5. **Knockout bracket stored as `match` rows** with `stage = QF | SF | THIRD_PLACE | FINAL`. Seed slots reference group positions (`A1`, `D2`, …) resolved at generation time.
6. **Head-to-head tiebreaker** — pure function over tied subset of players using their mutual matches; falls back to alphabetical if still tied.
7. **No WebSockets in v1** — PRD lists live updates as a future improvement. Dashboard polling (30s stale time on TanStack Query) is enough.

---

## 3. Tech Stack

| Layer       | Choice                                                   |
|-------------|----------------------------------------------------------|
| Backend     | Java 21, Spring Boot 3.3, Spring Security, JPA/Hibernate |
| Auth        | JWT (jjwt 0.12), BCrypt                                  |
| DB          | PostgreSQL 16                                            |
| Migrations  | Flyway                                                   |
| Storage     | Cloudinary (avatars)                                     |
| Tests       | JUnit 5, Testcontainers, MockMvc                         |
| Frontend    | React 18, Vite, TypeScript                               |
| Styling     | Tailwind CSS, shadcn/ui                                  |
| State       | TanStack Query, React Context (auth)                     |
| Forms       | react-hook-form + zod                                    |
| Animation   | Framer Motion, canvas-confetti                           |
| Charts      | Recharts                                                 |
| Icons       | lucide-react                                             |
| Deploy      | Vercel (FE), Railway/Render (BE), Neon (DB)              |

---

## 4. Project Layout

```
Exa-ESports/
├── backend/                        # Spring Boot
│   ├── pom.xml
│   ├── src/main/java/com/exabyting/esports/
│   │   ├── config/                 # SecurityConfig, CorsConfig, CloudinaryConfig
│   │   ├── auth/                   # JWT, filters, AdminUser
│   │   ├── common/                 # ApiResponse, exceptions
│   │   ├── tournament/
│   │   ├── player/
│   │   ├── group/
│   │   ├── match/
│   │   ├── goal/
│   │   ├── standings/
│   │   ├── knockout/
│   │   ├── fixture/
│   │   ├── result/
│   │   ├── stats/
│   │   └── upload/
│   └── src/main/resources/
│       ├── application.yml
│       └── db/migration/           # Flyway V1__..., V2__...
├── frontend/                       # Vite + React + TS
│   ├── package.json
│   ├── tailwind.config.js
│   └── src/
│       ├── api/                    # client + hooks/{usePlayers,useMatches,...}
│       ├── components/{ui,layout}/
│       ├── pages/                  # public + admin
│       ├── routes/                 # AppRouter, ProtectedRoute
│       ├── context/                # AuthContext
│       └── lib/                    # cn, types, constants
├── docker-compose.yml
├── .env.example
├── docs/                           # schema.md, knockout.md, deployment.md
└── PLAN.md                         # this file
```

---

## 5. Database Schema (summary)

Full SQL in `backend/src/main/resources/db/migration/V1__create_core_tables.sql`.

| Table         | Purpose                                                |
|---------------|--------------------------------------------------------|
| `tournament`  | Single active row; status + currentStage               |
| `admin_user`  | Admin login credentials (BCrypt)                       |
| `group_table` | Groups A, B, C, D (name + order)                       |
| `player`      | Name, avatar, group_id, cached stats, rank, status     |
| `match`       | Stage, group, players, score, winner, status, schedule |
| `goal`        | match_id, player_id (scorer), minute, own_goal         |

Enums:
- `tournament.status`: `DRAFT`, `ACTIVE`, `COMPLETED`
- `tournament.current_stage`: `REGISTRATION`, `GROUP_STAGE`, `KNOCKOUT`, `COMPLETED`
- `match.stage`: `GROUP`, `QUARTERFINAL`, `SEMIFINAL`, `THIRD_PLACE`, `FINAL`
- `match.status`: `UPCOMING`, `LIVE`, `COMPLETED`, `CANCELLED`
- `player.status`: `SAFE`, `IN_RACE`, `ELIMINATED`, `NONE`

---

## 6. Task Waves (parallel execution strategy)

Each wave contains tasks that can run in parallel. Within a wave, tasks have no mutual dependencies.

### Wave 1 — Foundation (no dependencies)
- `0.1` Spring Boot scaffold
- `0.2` React + Vite scaffold
- `0.3` PostgreSQL schema + Flyway migrations
- `0.4` Docker Compose for local dev

### Wave 2 — Backend entities & CRUD (depends on 0.1, 0.3)
- `1.1` JWT auth → then parallel:
- `1.2` Player · `1.3` Group · `1.4` Tournament · `1.5` Match · `1.6` Goal · `1.7` Cloudinary

### Wave 2 — Frontend foundation (depends on 0.2)
- `3.1` Theme → `3.2` Routing → `3.3` API client → `3.4` Auth → `3.5` UI components
  - (3.1→3.2 are sequential; the rest can overlap)

### Wave 3 — Backend business logic (depends on Wave 2 entities)
- `2.1` Standings · `2.2` Round-robin · `2.3` Knockout · `2.5` Stats · `2.6` Dashboard
- `2.4` Result submission (depends on 2.1 + 2.3)
- `2.7` Integration tests (depends on all)
- `2.8` Head-to-head edge cases (depends on 2.1)

### Wave 4 — Public pages (depends on Wave 2 FE + BE APIs)
- `4.1` Dashboard · `4.2` Groups · `4.3` Fixtures · `4.4` Match detail
- `4.5` Knockout · `4.6` Top Scorers · `4.7` Stats · `4.8` Player profile · `4.9` Players list

### Wave 5 — Admin UI (depends on Waves 3 + 4)
- `5.1` Layout + Players · `5.2` Groups · `5.3` Fixtures · `5.4` Results
- `5.5` Knockout · `5.6` Settings

### Wave 6 — Polish & deploy (depends on Wave 5)
- `6.1` Animations · `6.2` Champion celebration · `6.3` Mobile responsive
- `6.4` E2E tests · `6.5` Deployment

---

## 7. Full Task List

### Wave 1 — Foundation

#### 0.1 — Spring Boot backend scaffold
Scaffold Java Spring Boot at `/backend`.
- Spring Boot 3.3, Java 21, Maven
- `pom.xml`: spring-boot-starter-{web, data-jpa, validation, security, test}, flyway-database-postgresql, postgresql, jjwt-api/impl/jackson (0.12.x), lombok, mapstruct
- Package `com.exabyting.esports` with subpackages: `config`, `auth`, `common`, `tournament`, `player`, `group`, `match`, `goal`, `standings`, `knockout`, `fixture`, `result`, `stats`, `upload`
- `application.yml` reads env: `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_ORIGIN`, `CLOUDINARY_*`
- Global `@RestControllerAdvice`, `ApiResponse<T>` wrapper `{success, data, error, timestamp}`
- `CorsConfig` allows `FRONTEND_ORIGIN`
- `GET /api/health` → `{status:"UP"}`
- **Done when**: `mvn spring-boot:run` boots on :8080; `/api/health` returns 200.

#### 0.2 — React + Vite + Tailwind frontend scaffold
Scaffold React frontend at `/frontend`.
- Vite + React 18 + TypeScript
- Tailwind 3, shadcn/ui init (button, card, dialog, dropdown-menu, form, input, label, select, table, tabs, toast, tooltip, badge, avatar, skeleton)
- Deps: `@tanstack/react-query`, `react-router-dom`, `axios`, `framer-motion`, `lucide-react`, `react-hook-form`, `zod`, `@hookform/resolvers`, `recharts`, `canvas-confetti`, `date-fns`, `@fontsource/{rajdhani,oswald,inter}`
- Folder structure: `src/{pages,components/{ui,layout},api/hooks,hooks,context,lib,routes}`
- `VITE_API_URL` env var
- MainLayout with header (logo, nav, login) + footer
- Routes stubbed: `/`, `/groups`, `/fixtures`, `/knockout`, `/scorers`, `/stats`, `/players`, `/players/:id`, `/matches/:id`, `/login`, `/admin/*`
- **Done when**: `npm run dev` boots on :5173; nav renders; stub pages show placeholder.

#### 0.3 — PostgreSQL schema + Flyway migrations
Create `backend/src/main/resources/db/migration/`.
- `V1__create_core_tables.sql`:
  - `tournament` (id, name, status, current_stage, started_at, ended_at, champion_player_id)
  - `admin_user` (id, username, email, password_hash, created_at)
  - `group_table` (id, name, tournament_id, order_idx)
  - `player` (id, name, avatar_url, group_id, played, wins, draws, losses, gf, ga, gd, points, rank, status, created_at)
  - `match` (id, stage, group_id, player_a_id, player_b_id, score_a, score_b, winner_id, status, scheduled_at, week, day, motm_player_id, notes, created_at, updated_at)
  - `goal` (id, match_id, player_id, minute, own_goal)
  - Indexes on hot paths: `(stage,status)`, `(group_id)`, `(scheduled_at)`, `(player_id)` on goals
- `V2__seed_admin.sql` (placeholder bcrypt admin)
- `db/seed.sql` with sample players (Mostofa, Suman, Rifat, Mukitul, Chandra)
- `docs/schema.md` ERD description
- **Done when**: `mvn flyway:migrate` succeeds; tables + indexes present.

#### 0.4 — Docker Compose for local dev
Create `docker-compose.yml`.
- `postgres:16-alpine` with volume + healthcheck, exposed :5432
- `pgadmin` on :5050
- (No backend/frontend containers — devs run those via mvn/npm)
- `.env.example` at root: `POSTGRES_*`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRATION`, `FRONTEND_ORIGIN`, `CLOUDINARY_*`, `VITE_API_URL`
- Top-level `README.md` linking to backend/frontend/docker
- **Done when**: `docker compose up -d` boots a healthy Postgres.

---

### Wave 2 — Backend entities & CRUD

#### 1.1 — JWT auth & Spring Security
- `config/SecurityConfig.java`: stateless, CSRF off, CORS via bean, permit `/api/health`, `/api/auth/**`, GET on `/api/public/**`; require `ROLE_ADMIN` for `/api/admin/**`
- `auth/JwtService.java`: generate/parse/validate, configurable expiry
- `auth/JwtAuthFilter.java`: OncePerRequestFilter — extract Bearer, validate, set SecurityContext
- `auth/AdminUserDetailsServiceImpl` implements UserDetailsService
- `auth/AdminUser` entity + repo (table: admin_user)
- `auth/AuthController.java`: `POST /api/auth/login` → `{token, expiresAt}`
- BCryptPasswordEncoder bean
- Bootstrap first admin at startup from `app.admin.bootstrap.{username,password}` if none exists
- **Depends on**: 0.1

#### 1.2 — Player entity, repo, service, controller
- Entity `Player` mirroring schema
- `PlayerRepository`: `findByGroupId`, `findByStatus`, `findFirstByOrderByPointsDesc`
- DTOs: `PlayerDto`, `PlayerCreateDto`, `PlayerUpdateDto` + MapStruct mapper
- `PlayerService`: list, get, create, update, delete (only if no completed matches), `assignGroup`, `updateAvatar`
- `PlayerController`:
  - `GET /api/public/players`, `GET /api/public/players/{id}`, `GET /api/public/players/{id}/stats`
  - `POST/PUT/DELETE /api/admin/players[/{id}]`
- Unit tests
- **Depends on**: 0.1, 0.3, 1.1

#### 1.3 — Group entity, repo, service, controller
- Entity `GroupTable` (table `group_table`)
- `GroupRepository`: `findAllByOrderByOrder()`, `findByName()`
- DTOs: `GroupDto`, `GroupWithPlayersDto`
- `GroupService`: list (with players), create, rename, reorder, movePlayer, delete (fails if non-empty)
- `GroupController`:
  - `GET /api/public/groups`, `GET /api/public/groups/{id}/standings`
  - `POST/PUT/DELETE /api/admin/groups[/{id}]`
- **Depends on**: 0.3, 1.1, 1.2

#### 1.4 — Tournament entity, service, controller
- Entity + enums `TournamentStatus`, `Stage`
- `TournamentService`:
  - `getActive()`, `start()`, `advanceTo(stage)`, `complete()` (sets champion from FINAL winner, ended_at)
  - `reset(confirm)` — destructive, requires `confirm: 'RESET'`; deletes matches+goals, zeroes player stats, status=DRAFT, stage=REGISTRATION
  - `updateSettings(name)`
- Bootstrap single Tournament row if none exists
- `TournamentController`:
  - `GET /api/public/tournament` (dashboard — see 2.6)
  - `POST /api/admin/tournament/{start,advance,complete,reset}`, `PUT /api/admin/tournament`
- **Depends on**: 0.3, 1.1

#### 1.5 — Match entity, repo, service, controller
- Entity + enums `Stage`, `MatchStatus`
- `MatchRepository`: `findByStageAndStatus`, `findByGroupIdOrderByScheduledAt`, `findByWeekAndDay`, `findFirstByStageAndStatusOrderByScheduledAt` (next match), `findByStatus`
- DTOs: `MatchDto`, `MatchDetailDto` (with goals, motm, notes)
- `MatchService`: list (with filters), get, create (validates players same group for GROUP stage), update (only UPCOMING), delete (only UPCOMING), setLive, cancel, groupByWeekDay, getRecentForPlayer
- `MatchController`:
  - `GET /api/public/matches?stage=&groupId=&week=&status=`, `GET /api/public/matches/{id}`, `GET /api/public/matches/next`, `GET /api/public/players/{id}/matches?limit=`
  - `POST/PUT/DELETE /api/admin/matches[/{id}]`, `POST /api/admin/matches/{id}/{live,cancel}`
- **Depends on**: 0.3, 1.1, 1.2

#### 1.6 — Goal entity, repo, service, controller
- Entity `Goal`
- `GoalRepository`: `findByMatchId`, `findByPlayerId`, `countGoalsByPlayerId`, `findAllByMatchIdIn`
- `GoalService`:
  - `recordForMatch(matchId, goals)` — replaces all goals for the match (called within ResultService transaction)
  - `findByMatch`, `findByPlayer` (goals + matches + average + hat-tricks count)
  - `topScorers(limit)` — single grouped query returns `{playerId, name, avatar, goals, matches, average, hatTricks}`
  - Hat-trick = 3+ goals by one player in a single match
- `GoalController`:
  - `GET /api/public/scorers?limit=20`, `GET /api/public/scorers/{playerId}/breakdown`
- **Depends on**: 0.3, 1.5

#### 1.7 — Cloudinary integration for avatars
- Deps: `com.cloudinary:cloudinary-http44`
- `config/CloudinaryConfig.java` reads `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET`
- `service/CloudinaryService.java`: `upload(MultipartFile, publicId)`, `delete(publicId)`
- `controller/UploadController.java`: `POST /api/upload/avatar` (admin) → `{url}`
- Validation: max 2MB, image/* only
- Fallback to local `/uploads/` if Cloudinary creds missing (dev only)
- Wire into `PlayerService.updateAvatar`
- **Depends on**: 0.1, 1.2

---

### Wave 3 — Backend business logic

#### 2.1 — Standings calculation service
- `StandingsService`:
  - `computeForGroup(groupId)` → ordered `StandingRow`
  - `computeForAllGroups()` → map
  - `apply(groupId)` — persists rank + status
  - `recomputeAll()` — full rec
- Ranking cascade:
  1. Points desc
  2. Goal difference desc
  3. Goals for desc
  4. Head-to-head (mini-league among tied players; ranked by points → GD → GF)
  5. Alphabetical asc
- Qualification (default 2 qualifiers per group):
  - All matches done → top N SAFE, rest ELIMINATED
  - Otherwise → simulate remaining matches across all W/D/L outcomes: qualifies in all = SAFE; in none = ELIMINATED; else IN RACE
- Unit tests for every tiebreaker branch
- `GET /api/public/standings?groupId=`, `GET /api/public/standings`
- **Depends on**: 1.2, 1.3, 1.5

#### 2.2 — Round-robin fixture generator
- `FixtureService`:
  - `generateGroupFixtures(groupId, config)`, `generateAllGroups(config)`, `clearGroupFixtures(groupId)`
  - Circle method, handles odd team counts via bye
  - Validates: no regeneration if completed matches exist
- `FixtureConfigDto`: startDate, daysPerWeek, matchesPerDay, timeSlots (e.g. `['18:00','18:30']`), weeksToSpreadAcross
- Endpoints: `POST /api/admin/fixtures/generate-group`, `POST /api/admin/fixtures/generate-all`, `DELETE /api/admin/fixtures/group/{groupId}`
- 5-player group → 10 matches
- **Depends on**: 1.3, 1.5

#### 2.3 — Knockout bracket generator + advancement
- `KnockoutService`:
  - `generateBracket()` — seeds QF: `A1vD2`, `B1vC2`, `C1vB2`, `D1vA2`; creates placeholder SF/THIRD_PLACE/FINAL; sets stage=KNOCKOUT; locks group stage
  - `onKnockoutMatchCompleted(matchId)` — populates next round:
    - QF all done → SF (QF1vQF2 winner, QF3vQF4 winner)
    - SF both done → THIRD_PLACE (losers), FINAL (winners)
    - FINAL done → set champion, status=COMPLETED, endedAt
  - `resetBracket()` — clears knockout matches
- `docs/knockout.md` with bracket diagram
- `GET /api/public/knockout/bracket`, `POST /api/admin/knockout/{generate,reset}`
- **Depends on**: 1.4, 1.5, 2.1

#### 2.4 — Result submission service (transactional auto-update)
- `ResultService.submitResult(matchId, ResultDto)` `@Transactional`:
  1. Load match, assert status ∈ {UPCOMING, LIVE}
  2. Validate scorers ⊂ {playerA, playerB}; goal sums match scores
  3. Save match COMPLETED + winner (draw allowed in GROUP only)
  4. Replace goals
  5. `StandingsService.recomputeAll()`
  6. If `match.stage != GROUP` → `KnockoutService.onKnockoutMatchCompleted(matchId)`
- `editResult` (recompute), `clearResult` (revert to UPCOMING + recompute)
- `ResultDto`, `GoalDto`
- `POST /api/admin/matches/{id}/result`, `DELETE /api/admin/matches/{id}/result`
- Validation: draw in knockout returns 400; MOTM must be one of the two players
- **Depends on**: 1.5, 1.6, 2.1, 2.3

#### 2.5 — Statistics aggregation service
- `StatsService.tournamentStats()` returns:
  - totalGoals, totalMatches, matchesPlayed, totalPlayers, totalGroups, avgGoalsPerMatch
  - biggestWin (match + players)
  - topScorer, mostWins, bestGd, longestWinStreak, cleanSheets, mostGoalsInMatch
- Streak: iterate matches ordered by date, count consecutive wins
- Clean sheet: count matches where GA=0 and played>0
- `GET /api/public/stats`
- **Depends on**: 1.5, 1.6

#### 2.6 — Dashboard aggregation endpoint
- `DashboardService.buildDashboard()` → `DashboardDto`:
  - tournamentName, status, currentStage
  - nextMatch, matchesPlayed, remainingMatches, totalMatches
  - currentLeader, currentTopScorer
  - totalGoals, totalPlayers, totalGroups
  - champion (if COMPLETED)
- Wire into `GET /api/public/tournament`
- `@Cacheable("dashboard")` 30s, evict on result submission
- **Depends on**: 1.4, 1.6, 2.5

#### 2.7 — Integration tests for full tournament flow
- `TournamentFlowIntegrationTest`:
  - Create tournament, 2 groups of 4 players each
  - Generate round-robin, submit results, verify standings/ranks/statuses update
  - Generate knockout, verify QF seeds
  - Submit QF → SF populated → SF → FINAL+THIRD_PLACE populated → FINAL → champion set, COMPLETED
- `RankingEdgeCasesTest`: ties on points, points+GD, points+GD+GF, 3-way tie
- `@SpringBootTest` + Testcontainers postgres
- **Depends on**: all of Wave 2 + 2.1–2.6

#### 2.8 — Head-to-head logic + edge case tests
- Promote head-to-head into `HeadToHeadService` if tangled
- `POST /api/admin/debug/recompute-standings`, `GET /api/admin/debug/head-to-head?groupIds=`
- Tests: 2-player tie, 3-player tie, 3-player tie still tied → alphabetical, all-done group, no-matches group, mid-stage additions, draws
- **Depends on**: 2.1

---

### Wave 2/3 — Frontend foundation

#### 3.1 — Theme + global styles
- `tailwind.config.js`: navy palette (950 #0a192f, 900 #0d1b2a, 800 #102a43, 700 #1b3a5f), accent #00a8ff, gold #fbbf24, status colors, muted #94a3b8
- fontFamily: display = Rajdhani/Oswald, body = Inter (via fontsource)
- `index.css`: navy bg with radial spotlight gradient, white text
- `components/Brand.tsx`: "WORLD CUP FEST" badge, "EXA E-SPORTS" title, "Powered by Exabyting"
- `lib/cn.ts` class-merge helper
- **Done when**: any stub page looks like the fixture.jpeg aesthetic.

#### 3.2 — Routing + layout + navigation
- `routes/AppRouter.tsx` with all routes
- `routes/ProtectedRoute.tsx` (checks AuthContext)
- `components/layout/MainLayout.tsx`, `Header.tsx`, `Footer.tsx`, `MobileNav.tsx`
- Nav items: Dashboard, Groups, Fixtures, Knockout, Top Scorers, Statistics, Players, Admin (admin only)
- Active link styling, scroll-to-top on route change
- **Depends on**: 0.2, 3.1

#### 3.3 — API client + TanStack Query setup
- `api/client.ts`: axios instance, baseURL=`VITE_API_URL`, request interceptor adds JWT, response interceptor unwraps `ApiResponse` + toasts errors
- `api/types.ts`: TS types matching backend DTOs
- `api/hooks/` per domain: `usePlayers`, `useGroups`, `useMatches`, `useStandings`, `useKnockout`, `useScorers`, `useStats`, `useTournament`, `useAuth`
- `api/queryClient.ts`: staleTime 30s, retry 1
- `QueryClientProvider` + shadcn `ToastProvider` in `main.tsx`
- **Depends on**: 0.2

#### 3.4 — Auth/login page + protected routes
- `pages/Login.tsx`: react-hook-form + zod, calls `useLogin`, stores token, redirects `/admin`
- `context/AuthContext.tsx`: `{isAuthenticated, username, role, login, logout}`; token in `localStorage['esports_token']`
- Wire `ProtectedRoute` to AuthContext
- `components/UserMenu.tsx` dropdown in header
- **Depends on**: 3.2, 3.3

#### 3.5 — Reusable UI components
In `src/components/`:
- `MatchCard.tsx` (variants: upcoming/completed/live)
- `StandingsTable.tsx` (P/W/D/L/GF/GA/GD/Pts + status badge)
- `StatusBadge.tsx` (SAFE/IN RACE/ELIMINATED/UPCOMING/LIVE/COMPLETED)
- `PlayerChip.tsx`, `GroupCard.tsx`, `StageHeader.tsx`, `StatCard.tsx`, `SectionTitle.tsx`
- `Loader.tsx`, `EmptyState.tsx`, `ErrorState.tsx`
- All typed, optional demo page
- **Depends on**: 3.1

---

### Wave 4 — Public pages

#### 4.1 — Dashboard page
- Hero banner (tournament name, status pill, stage badge, spotlight bg)
- "Next Match" card (large)
- Quick stats grid (6 tiles): Players, Groups, Matches Played, Total Goals, Current Leader, Top Scorer
- COMPLETED → champion card with gold styling
- Progress bar: matchesPlayed / totalMatches
- Admin CTA: "Enter Result" if a match is today
- Uses `useDashboard()`; skeletons during load
- **Depends on**: 3.2, 3.3, 3.5, 2.6

#### 4.2 — Groups & standings page
- 4 group cards side-by-side (per fixture.jpeg)
- Standings tables per group with status badges
- Click player → profile; highlight qualified positions (top 2)
- 2×2 grid on tablet, stacked on mobile
- Uses `useGroups()` + `useAllStandings()`
- **Depends on**: 3.5, 2.1

#### 4.3 — Fixtures page (week/day grouping)
- Two columns: WEEK 1 | WEEK 2
- Day cards: "DAY 1 - THU, JULY 2"
- Match cards: time on left (accent), players on right, score if completed
- Filters: stage toggle (Group/Knockout), group filter
- Click → `/matches/:id`
- Status badges (LIVE pulse, COMPLETED check)
- Group matches by week/day on client
- Empty state when no fixtures generated
- **Depends on**: 3.5, 1.5

#### 4.4 — Match detail page
- Header: stage badge, status, scheduled time
- Big score: PlayerA | scoreA - scoreB | PlayerB
- Winner highlight (gold border)
- Goal scorers with minutes (e.g. "Mostofa ⚽ 23', 67'")
- MOTM badge, match notes
- Admin CTA: "Edit Result"
- **Depends on**: 3.5, 1.5

#### 4.5 — Knockout bracket page
- Three columns: QF | SF | Final
- QF: 4 match cards; SF: 2 (with TBD slots); Final: Third Place + Grand Final + Champion
- Connector lines (CSS/SVG)
- Winner green border, loser gray
- Champion set → confetti + gold champion card
- Horizontal scroll on mobile
- Empty state if bracket not generated
- **Depends on**: 3.5, 2.3

#### 4.6 — Top Scorers leaderboard
- Top 3 podium (gold/silver/bronze)
- Table: Rank | Player | Group | Goals | Matches | Avg | Hat Tricks
- Click row → profile
- Leader highlighted gold
- **Depends on**: 3.5, 1.6

#### 4.7 — Statistics page
- Grid of stat cards: Total Goals, Avg Goals/Match, Most Goals, Most Wins, Best GD, Longest Winning Streak, Most Clean Sheets, Biggest Win
- Each card: icon, label, value, sub-text; clickable to relevant player/match
- **Depends on**: 3.5, 2.5

#### 4.8 — Player profile page
- Header: avatar, name, group, rank, status
- Stat row: P/W/D/L/GF/GA/GD/Pts
- "Recent Matches" (last 5)
- "Performance Chart" (Recharts: cumulative points over matches)
- "Goal Distribution" bar chart
- Top scorer golden boot badge
- Admin CTA: "Edit Player"
- **Depends on**: 3.5, 1.2

#### 4.9 — Players list page
- Grid of player cards (avatar, name, group, rank, points)
- Sort: Name | Group | Rank | Goals
- Filter by group; search by name
- Click → profile
- Status badge on each card
- **Depends on**: 3.5, 1.2

---

### Wave 5 — Admin UI

#### 5.1 — Admin layout + Player management
- `pages/admin/AdminLayout.tsx`: sidebar (Players, Groups, Fixtures, Results, Knockout, Settings), "Back to site" link, user menu
- `/admin/*` renders AdminLayout with Outlet
- `pages/admin/AdminPlayers.tsx`:
  - Table: avatar, name, group, played, points, rank, status, actions
  - Add Player dialog (name, group select, avatar upload)
  - Edit dialog, delete with confirmation
  - Avatar upload via upload endpoint
- Uses player hooks; toasts on success/error
- **Depends on**: 3.3, 3.4, 1.2, 1.7

#### 5.2 — Group management
- List with inline rename
- Add/reorder/delete groups
- For each group: player list with "Move to..." dropdown
- Delete only if empty
- "View standings" link
- **Depends on**: 3.3, 1.3

#### 5.3 — Fixture management
- Tabs: Group Stage | Knockout
- Auto-generate panel (start date, days per week, matches per day, time slots) → `useGenerateAllFixtures`
- Single-group generation option
- Existing fixtures list (grouped by week/day) with delete (UPCOMING only)
- Manual match dialog
- "Clear all" (destructive, confirm)
- **Depends on**: 3.3, 1.5, 2.2

#### 5.4 — Result entry
- `pages/admin/AdminResults.tsx`: list of matches needing results (filter by status)
- `components/admin/ResultEntryDialog.tsx`:
  - Match header (players, stage, time)
  - Score inputs (number, 0+)
  - Goal scorers: per-player, with minute inputs; add/remove buttons
  - MOTM dropdown (playerA or playerB)
  - Notes textarea
  - Validation: goal sums match scores; MOTM one of two; draw not allowed in knockout
  - Submit → invalidate standings/scorers/bracket/dashboard
- Edit mode (pre-filled), Clear Result (with confirmation)
- **Depends on**: 3.3, 2.4

#### 5.5 — Knockout management
- Status banner (generated or not)
- "Generate Bracket" (disabled if group stage incomplete; confirmation modal)
- "Reset Bracket" (destructive, confirm)
- Bracket preview (read-only)
- Per-match link to result entry
- Champion banner when COMPLETED
- **Depends on**: 3.3, 2.3

#### 5.6 — Tournament settings + reset
- Tournament name (editable)
- Status dropdown (DRAFT/ACTIVE/COMPLETED) with confirmation
- Current stage display
- Start Tournament, End Tournament buttons
- Reset Tournament (typed confirmation modal, deletes matches+goals+stats)
- Optional: admin users list
- **Depends on**: 3.3, 1.4

---

### Wave 6 — Polish & deploy

#### 6.1 — Framer Motion animations
- Route transitions (`AnimatePresence` fade/slide)
- Stagger list animations
- Match card hover lift; goal score "pop"
- LIVE badge pulse
- Standings row re-order layout animation
- Knockout winner glow
- Top scorers count-up; stats number tween
- Skeleton shimmer
- Respect `prefers-reduced-motion`
- **Depends on**: all Wave 4 pages

#### 6.2 — Champion celebration
- `components/ChampionCelebration.tsx` triggers when COMPLETED on dashboard or knockout page
- `canvas-confetti` burst (5s)
- Gold champion card: avatar, name, "CHAMPION", trophy icon, glow pulse
- Tournament recap popover: top scorer, most wins, biggest win
- Re-trigger button, dismiss via localStorage per tournament
- Mobile-safe particle count
- **Depends on**: 4.1, 4.5, 1.4

#### 6.3 — Mobile responsive pass
- Dashboard: stats grid 4→2→1; hero stacks
- Groups: 4→2→1; standings tables horizontally scroll
- Fixtures: WEEK columns stack; day cards full width
- Knockout: horizontal scroll with sticky labels
- Top Scorers: table → card list
- Statistics: 4→2→1
- Player profile: header stacks; charts resize
- Admin sidebar → hamburger; tables scroll
- Test at 375px, 768px, 1280px+
- Touch targets ≥ 44px; no hover-only
- **Depends on**: all Wave 4 + 5 pages

#### 6.4 — E2E tests (Playwright)
- Install `@playwright/test`
- `playwright.config.ts`: baseURL :5173, dev server auto-start, test DB
- Specs: `auth`, `players`, `groups`, `fixtures`, `results`, `knockout`, `public`
- Run on every PR via GitHub Actions
- Backend Testcontainers tests run in CI
- **Depends on**: all features complete

#### 6.5 — Deployment setup
- Backend Dockerfile (multi-stage maven → eclipse-temurin:21-jre)
- Deploy to Railway/Render; env vars: DATABASE_URL, JWT_SECRET, FRONTEND_ORIGIN, CLOUDINARY_*
- `spring.flyway.enabled=true` (migrate on startup)
- Frontend: deploy via Vercel; `VITE_API_URL` env; SPA fallback in `vercel.json`
- Neon PostgreSQL; run migrations
- GitHub Actions: push to main → tests; release tag → deploy
- Domain + HTTPS; document URLs + admin creds in `docs/deployment.md`
- **Depends on**: everything

---

## 8. Critical Path

The longest dependency chain (any single agent following this completes the spine of the app):

```
0.1 → 1.1 → 1.5 → 2.1 → 2.4 → 5.4 → 6.4 → 6.5
```

Everything else can branch off this spine in parallel.

---

## 9. Notes for AI Agents

- **Each task is self-contained.** File paths, schemas, endpoints, and validation rules are spelled out — no conversation history needed.
- **Verify dependencies before starting.** Each task lists its dependencies at the bottom; check those tasks are `completed` via TaskList.
- **Tech stack matches:** Java 21 / Spring Boot 3 (backend), React 18 / Vite / TS (frontend), PostgreSQL (DB).
- **Claim before working.** Set a task to `in_progress` when you start, `completed` when done. This prevents two agents from editing the same files.
- **Run tests after each task.** If a task introduces failures outside its scope, flag them rather than papering over.
- **Don't add undocumented features.** Scope creep kills parallel work — if something feels missing, ask before adding it.
- **Backend conventions:**
  - Every entity mirrored from Flyway migration (don't auto-generate schema with JPA)
  - Controllers return `ApiResponse<T>`
  - Mutations that affect standings go through `ResultService` (never edit `player.points` directly)
- **Frontend conventions:**
  - All server state via TanStack Query hooks (no fetch in components)
  - All forms via react-hook-form + zod
  - Dark theme tokens from `tailwind.config.js`; no inline colors
