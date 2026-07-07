#!/bin/sh
# Container entrypoint — runs both processes:
#   1. Spring Boot (backgrounded)
#   2. nginx (foreground, becomes PID 1 for signal handling)
#
# nginx fails fast if Spring Boot isn't up, but that's fine — the proxy
# just returns 502 until the jar is ready, and Spring Boot starts within
# a few seconds. Render's health check should allow ~30s grace.

set -e

echo "[entrypoint] starting Spring Boot..."
java -jar /app/backend.jar &

echo "[entrypoint] starting nginx..."
exec nginx -g 'daemon off;'
