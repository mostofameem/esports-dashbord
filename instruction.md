# Testing the Exa E-Sports Implementation

End-to-end guide for running the full stack locally and walking through every
feature. Covers: prerequisites, first-time setup, booting the stack, the
recommended test flow (groups → players → fixtures → results → knockout →
champion), and how to run automated tests.

---

## 1. Prerequisites

Install these once:

| Tool                | Version    | Why                                   |
|---------------------|------------|---------------------------------------|
| Docker + Compose    | 28+        | Runs Postgres + pgAdmin               |
| Java JDK            | 21         | Backend                               |
| Maven               | 3.9+       | Backend build                         |
| Node.js             | 20+        | Frontend                              |
| npm                 | 10+        | Frontend deps                         |

Verify:

```bash
docker --version && java -version && mvn -version && node --version
```

---

## 2. First-time setup (do this once)

From the repo root:

```bash
# 2.1 Copy env templates
cp .env.example .env
cp frontend/.env.example frontend/.env

# 2. Install frontend dependencies
cd frontend
npm install
cd ..

# 3. (Optional) Generate a real JWT secret
# Edit .env and replace JWT_SECRET with:
#   openssl rand -base64 64
```

The defaults in `.env.example` work out-of-the-box for local dev. The
`JWT_SECRET` placeholder is fine for testing but should be replaced for any
non-local deployment.

---

## 3. Boot the stack (3 terminals)

You need **three terminals running** — infra, backend, frontend.

### Terminal 1 — infrastructure (Postgres + pgAdmin)

```bash
docker compose up -d
docker compose ps        # both services should show "healthy"
```

- PostgreSQL on `localhost:5432` (db/user/pass = `esports` / `esports` / `esports_dev`)
- pgAdmin on http://localhost:5050 (`admin@exabyting.com` / `admin`)

### Terminal 2 — backend

```bash
cd backend
mvn spring-boot:run
```

Waits for Flyway migrations, then boots on http://localhost:8080.

**Smoke check:**
```bash
curl http://localhost:8080/api/health
# → {"status":"UP"}
```

On first boot, the backend auto-seeds:
- An admin user (`admin` / `admin123`)
- A default DRAFT tournament named **"Exa E-Sports World Cup"**

### Terminal 3 — frontend

```bash
cd frontend
npm run dev
```

Vite boots on http://localhost:5173.

**Smoke check:** open http://localhost:5173 in your browser. You should land on
the Dashboard with the tournament name in the header.

---

## 4. Recommended test flow

The backend starts empty (no players/groups/matches). Walk through this flow to
exercise every feature.

### 4.1 Log in as admin

1. Click **Login** in the header (or go to http://localhost:5173/login).
2. Sign in with `admin` / `admin123`.
3. You should be redirected to `/admin` (Overview).

### 4.2 Create groups

1. Admin sidebar → **Groups** (`/admin/groups`).
2. Click **Add group**, name it `Group A`, save.
3. Repeat for `Group B`, `Group C`, `Group D` (the knockout bracket seeds
   A1/B1/C1/D1 + runners-up, so 4 groups is the natural fit).

### 4.3 Add players

1. Admin sidebar → **Players** (`/admin/players`).
2. Click **Add player**, enter a name, assign to a group, save.
3. Add at least **4 players per group** (so round-robin has enough pairings).
   e.g. 16 players total across 4 groups.

### 4.4 Start the tournament

1. Admin sidebar → **Settings** (`/admin/settings`).
2. Click **Start tournament**. Stage moves from `REGISTRATION` → `GROUP_STAGE`.

### 4.5 Generate fixtures

1. Admin sidebar → **Fixtures** (`/admin/fixtures`).
2. Click **Generate** → **Generate for all groups**.
3. The page should populate with double round-robin matches per group, with
   scheduled times across the next 4 weeks.
4. Verify on the public **Fixtures** page (header → Fixtures) — matches should
   be grouped by week/day.

### 4.6 Enter results

1. Admin sidebar → **Results** (`/admin/results`).
2. Filter by **Upcoming**. Pick a match → click the **clipboard icon** →
   enter scores.
3. Try both:
   - **A win** (e.g. 2–1): scoreA=2, scoreB=1, optionally add MOTM and goal
     minutes.
   - **A draw** (e.g. 1–1): allowed only in group stage — knockout will block
     it.
4. After saving, switch the filter to **Completed** to see entered results.
5. Verify on the public **Groups** page — standings should update with
   points/GD.
6. Verify on **Top Scorers** — goal scorers appear with totals and hat-trick
   counts.

### 4.7 Finish the group stage

1. Enter results for **all** group matches (or enough that the standings look
   stable).
2. Admin → Settings → **Advance to Knockout** (stage → `KNOCKOUT`).

### 4.8 Generate the knockout bracket

1. Admin sidebar → **Knockout** (`/admin/knockout`).
2. Click **Generate**. Quarterfinals should seed from group standings:
   - QF1: A1 vs D2
   - QF2: B1 vs C2
   - QF3: C1 vs B2
   - QF4: D1 vs A2
3. Verify on the public **Knockout** page — QF/SF/Final/Third-place columns
   render. TBD slots show "To be decided".

### 4.9 Play through the knockout

1. Admin → Results → enter QF results (draws blocked — winner required).
   Advancing players auto-populate the SF slots.
2. Enter SF results → Final + Third-place slots populate.
3. Enter Third-place and Final results.

### 4.10 Crown the champion

1. Admin → Settings → **Complete tournament** → pick the finalist who won.
2. Verify on the public Knockout page — a confetti burst + animated trophy
   appear above the Champion card.

### 4.11 Browse the public site

Spend a few minutes clicking through to catch any visual/data bugs:

- **Dashboard** — hero stats, next match, current leader, top scorer.
- **Groups** — group cards + full standings tables.
- **Fixtures** — week/day grouping, filter by stage.
- **Match detail** — click any match → scoreboard, scorers, MOTM.
- **Players** — search/sort, click a player → profile with stats + recent
  matches.
- **Statistics** — headline stats + leader cards (most wins, best GD, etc.).
- **Top Scorers** — podium + full table.

---

## 5. Edge cases worth checking

| Scenario                              | How                                          |
|---------------------------------------|----------------------------------------------|
| Edit a completed result               | Admin → Results → pencil icon on a completed match |
| Clear a result                        | Admin → Results → trash icon on a completed match |
| Regenerate fixtures                   | Admin → Fixtures → Generate again (newest fixtures replace if you cleared first) |
| Reset knockout bracket                | Admin → Knockout → Reset                     |
| Tournament reset (destructive)        | Admin → Settings → Danger zone → type `RESET` |
| Mobile responsive                     | Resize browser to phone width; hamburger menu should appear |
| Logout                                | Header avatar → Sign out                     |

---

## 6. Running automated tests

### Backend unit test

```bash
cd backend
mvn test
```

This runs the standings ranking unit test (`StandingsServiceRankingTest`).

### Frontend type-check

```bash
cd frontend
npx tsc -p tsconfig.app.json --noEmit
```

### Frontend lint

```bash
cd frontend
npm run lint
```

---

## 7. Inspecting the database

Open pgAdmin at http://localhost:5050:

1. Log in with `admin@exabyting.com` / `admin`.
2. Add a server:
   - **General → Name:** `esports-local`
   - **Connection → Host:** `localhost`
   - **Port:** `5432`
   - **Username:** `esports`
   - **Password:** `esports_dev`
   - **Database:** `esports`
3. Browse tables under `Servers → esports-local → Databases → esports → Schemas → public → Tables`.

Useful tables to peek at while testing: `player`, `group_table`, `match`,
`goal`, `tournament`, `admin_user`.

Or via psql in the container:

```bash
docker exec -it esports-postgres psql -U esports -d esports
# e.g.  SELECT id, name, group_id, points, rank FROM player ORDER BY group_id, rank;
```

---

## 8. Stopping & cleaning up

```bash
docker compose stop          # stop containers, keep data
docker compose down          # stop + remove containers, keep data volumes
docker compose down -v       # ⚠️ destructive: wipe all DB data
```

After `down -v`, the next `docker compose up -d` + `mvn spring-boot:run` will
re-run migrations and re-seed the admin user + default tournament.

---

## 9. Troubleshooting

| Symptom                                            | Fix                                                       |
|----------------------------------------------------|-----------------------------------------------------------|
| Backend boot fails with JDBC connection error      | `docker compose ps` — Postgres must be `healthy` first    |
| Flyway validation failed                           | `docker compose down -v` then restart to re-run migrations |
| Frontend shows blank page with CORS error          | Check `FRONTEND_ORIGIN` in `.env` matches `http://localhost:5173` |
| Login fails with 401                               | Confirm credentials `admin` / `admin123` (re-seed with `down -v` if needed) |
| Avatar upload fails                                | Cloudinary creds are optional — falls back to local FS. Check backend logs. |
| `npm install` fails on frontend                    | Ensure Node 20+ (`node --version`)                        |
| Port 5173/8080/5432 already in use                 | `lsof -i :5173` then kill the conflicting process         |

---

## 10. Quick reference — what's done, what's not

See [`task.md`](./task.md) for the authoritative progress tracker. As of this
writing, **39 of 44 tasks are complete** (89%): all public pages, all admin
pages, all backend services, animations, mobile responsive, and champion
celebration. Remaining: Playwright E2E tests (6.4) and deployment setup (6.5).
