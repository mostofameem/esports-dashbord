# Exa E-Sports Tournament

FIFA tournament management system for live, in-person esports events.
Java + Spring Boot backend, PostgreSQL database, React + Vite + TypeScript frontend.

This repository is a multi-agent implementation of the spec in [`prd.md`](./prd.md)
driven by the task breakdown in [`PLAN.md`](./PLAN.md) and tracked in
[`task.md`](./task.md).

---

## Repository layout

| Path          | Description                                            |
|---------------|--------------------------------------------------------|
| [`/backend`](./backend)   | Spring Boot 3 / Java 21 REST API            |
| [`/frontend`](./frontend) | React 18 + Vite + TypeScript SPA            |
| [`/docs`](./docs)         | Architecture docs (schema, knockout, deploy)|
| [`docker-compose.yml`](./docker-compose.yml) | Local dev infrastructure (Postgres + pgAdmin) |
| [`.env.example`](./.env.example)            | All required environment variables (template) |
| [`PLAN.md`](./PLAN.md)   | Full implementation plan + task list           |
| [`task.md`](./task.md)   | Agent task tracker                             |
| [`prd.md`](./prd.md)     | Product requirements                            |

---

## Quick start (local dev)

### Prerequisites

- [Docker](https://www.docker.com/) 28+ (with the `docker compose` plugin)
- Java 21 + Maven (for the backend)
- Node.js 20+ + npm (for the frontend)

### 1. Configure environment

Copy the template and adjust values if needed:

```bash
cp .env.example .env
```

### 2. Start infrastructure (Postgres + pgAdmin)

```bash
docker compose up -d
```

- PostgreSQL on `localhost:5432` (db: `esports`, user: `esports`)
- pgAdmin on http://localhost:5050 (log in with `admin@exabyting.com` / `admin`)

Verify Postgres is healthy:

```bash
docker compose ps
docker compose logs postgres
```

### 3. Run the backend

```bash
cd backend
mvn spring-boot:run
```

Backend boots on http://localhost:8080 — health check at
[`http://localhost:8080/api/health`](http://localhost:8080/api/health).

### 4. Run the frontend

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend boots on http://localhost:5173.

---

## Day-to-day commands

```bash
docker compose up -d        # start Postgres + pgAdmin in background
docker compose logs -f postgres   # tail Postgres logs
docker compose stop         # stop containers, keep data
docker compose down         # stop + remove containers, keep data volumes
docker compose down -v      # stop + remove containers AND data volumes (destructive)
```

---

## Where to look next

- New to the codebase? Read [`PLAN.md`](./PLAN.md) section 1 (Architecture Overview).
- Picking up a task? See [`task.md`](./task.md) for the current wave and claim status.
- Modeling data? See [`docs/schema.md`](./docs/schema.md) (once written) and the
  Flyway migrations under `backend/src/main/resources/db/migration/`.
