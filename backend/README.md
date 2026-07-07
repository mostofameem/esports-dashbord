# Exa E-Sports Backend

Spring Boot 3.3 backend for the Exa E-Sports FIFA tournament management system.

## Tech stack

- Java 21, Spring Boot 3.3
- Spring Web, Spring Data JPA, Spring Validation, Spring Security
- PostgreSQL 14+ via Flyway migrations
- JWT auth (jjwt 0.12)
- Lombok + MapStruct

## Prerequisites

- Java 21
- Maven 3.9+
- A running PostgreSQL instance (use `docker compose up postgres` from the project root, or any local/remote DB)

## Configuration

The application reads its configuration from environment variables. Sensible
local defaults are baked into `application.yml`, so you can run out-of-the-box
against `postgresql://localhost:5432/esports` with user/password `postgres`/`postgres`.

| Variable                  | Purpose                                          | Default                                          |
|---------------------------|--------------------------------------------------|--------------------------------------------------|
| `DATABASE_URL`            | Full JDBC URL (overrides split vars)             | built from `POSTGRES_*` below                    |
| `POSTGRES_HOST`           | DB host                                          | `localhost`                                      |
| `POSTGRES_PORT`           | DB port                                          | `5432`                                           |
| `POSTGRES_DB`             | DB name                                          | `esports`                                        |
| `POSTGRES_USER`           | DB user                                          | `postgres`                                       |
| `POSTGRES_PASSWORD`       | DB password                                      | `postgres`                                       |
| `JWT_SECRET`              | HMAC signing key for JWTs                        | insecure dev default (override in prod)          |
| `JWT_EXPIRATION`          | Token lifetime in ms                             | `86400000` (24h)                                 |
| `FRONTEND_ORIGIN`         | Allowed CORS origin                              | `http://localhost:5173`                          |
| `CLOUDINARY_CLOUD_NAME`   | Cloudinary cloud                                 | _(empty)_                                        |
| `CLOUDINARY_API_KEY`      | Cloudinary key                                   | _(empty)_                                        |
| `CLOUDINARY_API_SECRET`   | Cloudinary secret                                | _(empty)_                                        |
| `SPRING_PROFILES_ACTIVE`  | Spring profile                                   | `dev`                                            |

Copy `.env.example` at the project root into `.env` and adjust, or export the
vars in your shell.

## Run locally

```bash
# 1. Start Postgres (from project root)
docker compose up -d postgres

# 2. From this directory
cd backend
mvn spring-boot:run
```

The API is served from `http://localhost:8080/api` (note the `/api` context-path).

### Verify

```bash
curl http://localhost:8080/api/health
# -> { "success": true, "data": { "status": "UP" }, "error": null, "timestamp": "..." }
```

## Build

```bash
mvn clean package      # produces target/esports-backend-0.1.0-SNAPSHOT.jar
java -jar target/esports-backend-0.1.0-SNAPSHOT.jar
```

## Project layout

```
src/main/java/com/exabyting/esports/
├── SportsApplication.java        # entry point
├── config/                       # CORS, HealthController (SecurityConfig lands in task 1.1)
├── auth/                         # JWT, filters, AdminUser (task 1.1)
├── common/                       # ApiResponse, NotFoundException, GlobalExceptionHandler
├── tournament/  player/  group/
├── match/  goal/  standings/
├── knockout/  fixture/  result/
├── stats/  upload/
src/main/resources/
├── application.yml               # base config (env-driven)
├── application-dev.yml           # dev profile
└── db/migration/                 # Flyway V1__..., V2__... (task 0.3)
```

## Conventions

- Every controller returns `ApiResponse<T>`.
- Hibernate `ddl-auto=validate` — Flyway owns the schema.
- Mutations that affect standings flow through `ResultService` (never edit
  `player.points` directly).
