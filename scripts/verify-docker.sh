#!/usr/bin/env bash
# Networked step: pulls images. Builds the container, starts it and checks health, 404s, crawl
# hygiene, security headers and that the image is non-root and secret-free.
set -euo pipefail
fail_if() { if "$@"; then echo "FAIL: $*"; exit 1; fi; }
cp -n .env.example .env
set -a; . ./.env; set +a
export COMPOSE_PROJECT_NAME=qts-verify

docker compose config -q
docker compose build
trap 'docker compose down -v; rm -f .env.verify-created' EXIT
docker compose up -d --wait --wait-timeout 120

B="http://localhost:${FRONTEND_PORT:-8080}"
curl -fsS "$B/" | grep -q '<div id="root">' || { echo 'FAIL: / did not return the app shell'; exit 1; }
curl -fsS "$B/health" | grep -q '^ok$' || { echo 'FAIL: /health'; exit 1; }

# real 404 for unknown paths, with the app shell as the body
code=$(curl -s -o /dev/null -w '%{http_code}' "$B/definitely-not-a-page-xyz")
[ "$code" = "404" ] || { echo "FAIL: unknown URL returned $code, expected 404"; exit 1; }
curl -s "$B/definitely-not-a-page-xyz" | grep -q '<div id="root">' || { echo 'FAIL: 404 body is not the app shell'; exit 1; }

# noindex by default
curl -sI "$B/" | grep -qi '^x-robots-tag: noindex' || { echo 'FAIL: missing X-Robots-Tag noindex'; exit 1; }
curl -fsS "$B/robots.txt" | grep -q '^Disallow: /' || { echo 'FAIL: robots.txt should disallow'; exit 1; }

# security headers and caching
curl -sI "$B/" | grep -qi '^content-security-policy: default-src' || { echo 'FAIL: missing CSP'; exit 1; }
asset=$(curl -fsS "$B/" | grep -o '/assets/[^"]*\.js' | head -n1)
curl -sI "$B$asset" | grep -qi '^cache-control: max-age=31536000' || { echo 'FAIL: hashed assets not cached for a year'; exit 1; }
curl -sI "$B/index.html" | grep -qi '^cache-control: no-cache\|^cache-control: no-store\|max-age=0' || echo 'WARN: index.html cache headers unexpected'

# image hygiene
img=$(docker compose images -q frontend | head -n1)
fail_if docker run --rm --entrypoint sh "$img" -c 'find / -name ".env*" -not -path "/proc/*" 2>/dev/null | grep -q .'
fail_if docker compose exec -T frontend sh -c 'test "$(id -u)" = 0'

# survives a restart
docker compose restart
docker compose up -d --wait --wait-timeout 120
curl -fsS "$B/health" >/dev/null
echo 'docker verification passed'
