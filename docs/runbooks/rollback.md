# Rollback runbook

The simulator is a static, client-only app: no database, no backend, no secrets, no model. Rolling back means serving the previous build. Nothing else holds state.

## 1. Decide: roll back or fix forward
Roll back when users see wrong numbers (validation panel red on default settings), a blank page or console errors on load, a failed `/health` check, or a broken drag interaction. Fix forward for cosmetic problems with an obvious one-line fix.

## 2. Revert the application image
Images are tagged with the version and the commit SHA, so rollback targets an exact build.

```bash
# find the previous tag
docker image ls qts-frontend
# redeploy it
IMAGE_TAG=<previous-tag> docker compose up -d --no-build
# confirm
curl -fsS http://localhost:8080/health
curl -s http://localhost:8080/ | grep -c '<div id="root">'
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/definitely-not-a-page   # expect 404
```
Then open the app, drag the energy line, and check the validation pane shows PASS.

If it is deployed as plain static files instead, redeploy the previous `frontend/dist` artifact (the CI run uploads the build reports; rebuild with `git checkout <tag> && npm ci && npm run build` inside `frontend/`).

Browsers cache hashed assets for a year but never `index.html`, so users pick up the reverted build on their next page load.

## 3. Database
Not applicable: there is no database and no migrations.

## 4. Config
The only configuration is `.env` (ports, `SITE_URL`, `ALLOW_INDEXING`). To revert, restore the previous values and run `docker compose up -d`. There are no secrets; do not add any.

## 5. Model or integration outage / fallback
Not applicable: nothing is model-backed and there are no external services. The app already needs no network after load. If a dependency is the cause, pin the previous `frontend/package-lock.json` from the last good tag.

## 6. Crawl incidents
The app is meant to stay unindexed. If it was indexed by mistake: confirm `ALLOW_INDEXING` is `false` (the default), redeploy so the `X-Robots-Tag: noindex, nofollow` header and the disallow-all `robots.txt` are served, and request removal in Search Console if the host is verified there.

## 7. After
Write a short postmortem and add a regression test (usually in `frontend/src/domain/__tests__/` for physics errors, or `frontend/e2e/` for interaction errors).

## Service worker note (0.2.0+)
The app registers a service worker that precaches the build. After rolling back the image, browsers pick up the older `sw.js` on their next visit (nginx sends it with `Cache-Control: no-cache`), which replaces the cache because the cache name is a hash of the file list. A user who never goes online again keeps the version they had. To force everyone off a bad build, ship a fixed release rather than relying on deletion; there is no remote kill switch.
