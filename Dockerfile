# syntax=docker/dockerfile:1.7
#
# Combined image: nginx (frontend) + Spring Boot (backend), same origin.
# nginx serves /static/ from the React build and proxies /api/* to the
# Spring Boot process on localhost:8080 inside the container.
#
# Build context is the project root so both backend/ and frontend/ are
# reachable from a single Dockerfile.

# ---- Stage 1: Build frontend ----
FROM node:20-alpine AS frontend-build
WORKDIR /fe
COPY frontend/package*.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci
COPY frontend/ .
# Same-origin: nginx proxies /api → localhost:8080, so the browser uses a
# relative URL and there is no CORS to manage in prod.
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ---- Stage 2: Build backend ----
FROM maven:3.9-eclipse-temurin-21 AS backend-build
WORKDIR /be
COPY backend/pom.xml .
RUN --mount=type=cache,target=/root/.m2 \
    mvn -B -q -DskipTests dependency:go-offline
COPY backend/src ./src
RUN --mount=type=cache,target=/root/.m2 \
    mvn -B -q -DskipTests package

# ---- Stage 3: Runtime (nginx + JRE) ----
FROM eclipse-temurin:21-jre
WORKDIR /app

# nginx is the public-facing process; Spring Boot listens on localhost:8080.
RUN apt-get update \
    && apt-get install -y --no-install-recommends nginx \
    && rm -rf /var/lib/apt/lists/*

# Copy backend jar.
COPY --from=backend-build /be/target/*-SNAPSHOT.jar backend.jar

# Copy frontend build to nginx docroot.
COPY --from=frontend-build /fe/dist /var/www/html

# nginx config + entrypoint script.
COPY deploy/nginx.conf /etc/nginx/sites-available/default
COPY deploy/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 80

ENTRYPOINT ["/entrypoint.sh"]
