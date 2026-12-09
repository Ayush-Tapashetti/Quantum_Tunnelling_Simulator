# 04 Architecture (FROZEN)

Shape: **a static, client-only single-page app.** One TypeScript bundle served as static files. No backend, no database, no network calls after load. This follows directly from the Step 1 hard limit ("100% client-side") and from `model_backed: false`.

## Stack
| Dimension | Choice | Why (requirement or signal it serves) |
|---|---|---|
| Backend language | none | Hard limit: no server; all physics runs in the browser. |
| Node framework | none | Same. |
| ORM / database | none | `domain.json` persistence is `none`; every entity is an in-memory value. |
| Frontend language | TypeScript 6.0.3, `strict` | Hard limit: strict TS. TS 7.0 rejected because typescript-eslint 8.74 supports only < 6.1. |
| Frontend framework | React 19.3 + Vite 8.4 | SPA tool, no SSR needed (`seo_required: false`); Vite gives instant HMR and a small static build. |
| Rendering for SEO | none (client SPA, `noindex`) | `seo_required: false`; shared by link. |
| Frontend state | Zustand 5.1 | Params are shared by distant components (sliders, 3 plots, classical card, validation panel, Method drawer); per-slice selectors avoid re-rendering everything 60×/s. |
| Plotting | uPlot 1.6.32 (canvas) | FEAT-002 needs ~60 fps redraws of 4 series × 1 500 points; uPlot updates in place via `setData` without rebuilding the chart. |
| Maths typesetting | KaTeX 0.19.1 (bundled) | DIFF-002 shows the stencil and boundary rows as real equations, offline. |
| Styling and UI | Tailwind CSS 4.3 + Lucide icons | Matrix default; tokens come from Step 4B. |
| Fonts | @fontsource/jetbrains-mono (self-hosted) | No Google Fonts call, so it works offline after load. |
| Numerics | hand-written complex Thomas / TMM on `Float64Array` | DIFF-002 (transparent) and DIFF-003 (O(N), zero dependencies); a general linear-algebra library was cut in Step 2. |
| Offline | no runtime network; hand-written service worker emitted by `vite/swPlugin.ts` (0.2.0) | Signal `offline_first`; the soft limit needs reload-offline, which only a service worker gives. |
| Tests | Vitest 5.1 (unit + tolerance sweeps), Playwright 1.65 (e2e), tinybench 6.2 (bench) | Acceptance checks in `features.json` are numeric and perf-based. |
| Lint / format | ESLint 9.39 + typescript-eslint 8.74 + jsx-a11y + react-hooks; Prettier 3.10 | jsx-a11y supports ESLint ≤ 9, so ESLint 10 is rejected. |
| Containerisation | Docker: node:24-alpine build → nginx:stable-alpine runtime | `containers_allowed: true`; one static image, optional. Native `npm run dev` stays primary. |

## Dials
- **interactivity: `experimental`**: highest feature tag (FEAT-002), plus `heavy_interactivity` and `visual_polish: high`.
- **realtime: `none`**: updates are local recomputation; no push channel.
- **auth.mode: `none`**: FEAT-AUTH cut (no identity needed).
- **frontend.state: `zustand`**: no server state, so no TanStack Query.
- **seo.mode: `none`**: every response is `noindex`.
- **compute: main thread**, behind a worker-ready `engine/pipeline.ts`. Thomas is O(N) and N ≈ 1 000–4 000 at defaults; we move to a Web Worker only if `bench` shows > 8 ms median on the phone profile.

## Rendering & SEO
- Mode `none`. `index.html` carries `<meta name="robots" content="noindex">`. `public/robots.txt` is disallow-all. In the container, nginx adds `X-Robots-Tag: noindex` unless `ALLOW_INDEXING=true` (which stays false).
- History routing, routes `/` (lab) and `/learn` (concept guide); other unknown paths return a real 404 from nginx. Query parameters carry the lab state, never the hash.
- No canonical host or AI-crawler policy (not applicable while mode is `none`).

## Layering
The classic Router → Service → Model chain maps onto the browser like this, and the arrows never point backwards:

```
features/* (UI, "router")  ->  engine/pipeline.ts ("service")  ->  domain/* (pure "model")
          \-> state/store.ts (zustand) -/
```
- `domain/` is pure: no React, DOM, `performance.now`, `Math.random` or store imports. ESLint `no-restricted-imports` plus the 5B purity check enforce this. Timing is injected (`now`).
- `engine/` memoises `params.key → {grid, potential, solution, classical, validation, series}` and is the only caller of `domain/`. Its API returns plain values, so it can move into a worker without UI changes.
- Errors: domain errors (`InvalidParams`, `GridTooLarge`, `SingularSystem`) are typed classes in `domain/errors.ts`. The engine turns them into a `{status: 'error', code}` result and the UI shows them inline (for example "Grid too fine: reduce width"). There is no HTTP error envelope.
- `integrations/`: none.

## Data flow & trust boundaries
```mermaid
flowchart LR
  subgraph Host["Static host / nginx container (frontend)"]
    files["index.html + JS/CSS + fonts"]
  end
  subgraph Browser["User's browser (trust boundary: everything below runs on-device)"]
    ui["features/* UI\nsliders, plots, panels"]
    store["state/store.ts\nzustand"]
    eng["engine/pipeline.ts\nmemo cache"]
    dom["domain/*\nFDM, Thomas, analytic, TMM"]
  end
  files -- "one-time GET (HTTPS)" --> ui
  ui <--> store
  store --> eng
  eng --> dom
  dom --> eng
  eng --> ui
```
- The only network traffic is the initial static asset load. No third parties, no analytics, no cookies.

## Security & masking
- No PII is collected, so there is no masking pipeline. No secrets exist; `VITE_*` values are public by design.
- Input validation: every slider is clamped to `BarrierPreset.param_schema` ranges in the UI, *and* `buildPotential` / `makeGrid` re-validate (`InvalidParams`, `GridTooLarge`), so a crafted URL hash (P1) can't freeze the tab.
- nginx (Step 8): strict CSP `default-src 'self'` (KaTeX and fonts are bundled), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, long-cache hashed assets, no-cache `index.html`.
- CORS and rate limiting: not applicable (no API).

## Containers (decisions only; files in Step 8)
- Services: **`frontend` only**. Build stage `node:24-alpine` (`npm ci && npm run build`); runtime `nginx:stable-alpine`. Exact tag and digest are pinned in Step 8.
- Published port: `${FRONTEND_PORT:-8080}` → container 8080 (non-root nginx).
- No `/api` proxy (no backend). `/health` → static `200 ok` from nginx, used as the container healthcheck. No `/ready` (nothing to depend on).
- No volumes and no secrets. `SITE_URL` is a public build arg; `ALLOW_INDEXING` is runtime env read by `docker/40-seo.sh`. One image serves every environment.
- `docker-compose.dev.yml`: Vite dev server on 5173 with a bind mount.

## Folder structure
See `repo.structure.txt`.

## Environment variables
See `/.env.example` (ports, app version, SEO block with `ALLOW_INDEXING=false`).

## Pinned dependencies (looked up on npm, 2026-12-06)
**Runtime:** react 19.3.1, react-dom 19.3.1, zustand 5.1.0, uplot 1.6.32, katex 0.19.1, lucide-react 1.88.0, @fontsource/jetbrains-mono 5.3.0

**Dev:** typescript 6.0.3, vite 8.4.1, @vitejs/plugin-react 6.3.1, tailwindcss 4.3.5, @tailwindcss/vite 4.3.5, vitest 5.1.2, @playwright/test 1.65.2, tinybench 6.2.5, tsx 4.23.15, eslint 9.39.5, @eslint/js 9.39.5, typescript-eslint 8.74.0, eslint-plugin-jsx-a11y 6.10.2, eslint-plugin-react-hooks 7.1.1, globals 17.15.0, prettier 3.10.2, @types/react 19.3.3, @types/react-dom 19.3.0 (no PWA dependency: the service worker is generated by a 60-line Vite plugin)

**Base images:** node:24-alpine (build), nginx:stable-alpine (runtime); digests pinned in Step 8.

**Native toolchain:** Node ≥ 22.12 (Vite 8 requirement).

## Run commands
```
cd frontend
npm ci
npm run dev          # vite on :5173
npm run typecheck    # tsc --noEmit
npm run lint         # eslint .
npm test             # vitest run
npm run bench        # tsx scripts/bench.ts -> ../reports/bench.json
npm run build && npm run preview
npm run e2e          # playwright
# containers (Step 8)
docker compose up --build   # http://localhost:8080
```

## Pipeline adjustments (from this freeze)
- **Skipped:** 05a, 05a5, 05d-contract, 05c, 05d-handlers, 06a (no backend, API, integrations or generated client).
- **05b runs as "domain core":** implements every `domain.json` function in `frontend/src/domain/` with tests and a purity check, plus `engine/pipeline.ts` in place of transactional services.
- New DAG: `04 → {04b, 05b}` in parallel → `06b` (needs 04b) → `06c` (needs 05b + 06b) → 07 → 08 → 09.

## Decisions log
- No backend: rejected a Node or Python API because the Step 1 hard limit says client-only and the solve is O(N) and fast in the browser.
- TypeScript 6.0.3: rejected TS 7.0.2 (latest) because typescript-eslint 8.74 peers on TS < 6.1; revisit when it supports 7.
- ESLint 9.39.5: rejected ESLint 10 because eslint-plugin-jsx-a11y 6.10.2 peers on ESLint ≤ 9.
- uPlot: rejected Plotly (MB-scale bundle, slow full redraws), Recharts (SVG, too slow at 60 fps with ~6k points) and hand-written D3 (more code for the same result).
- Zustand: rejected React Context because a context update re-renders every consumer on each slider tick.
- Main-thread solve: rejected an up-front Web Worker as premature; the engine boundary keeps it a drop-in if the bench says so.
- Hand-written complex Thomas and TMM: rejected math.js / ml-matrix because transparency is a differentiator and the algorithms are about 100 lines.
- Self-hosted fonts and KaTeX: rejected CDN fonts and MathJax-from-CDN because they break the offline promise.
- Discrete-dispersion boundary conditions (Step 3): rejected continuum k at the leads because it leaks O(h²) spurious reflection into R; with discrete q, T + R = 1 to rounding, and accuracy is checked separately against analytic and TMM.
- `SITE_URL` as a public build arg: accepted that the bundle embeds it, because it is only used for a canonical tag and indexing is off.
- Containers: only one static `frontend` service; no db, cache or worker services because there is nothing to run server-side.
- (Step 8) nginx for `seo.mode none`: unknown paths return a real 404 whose body is the app shell (`error_page 404 /index.html`) instead of the skill's `try_files $uri /index.html` SPA fallback, because the only route is `/` and soft 404s are worse than a 404 that still shows the app's own not-found view. Image: `nginxinc/nginx-unprivileged:stable-alpine` (family tag; the exact digest is recorded by the first `docker compose build`).
- (0.2.0) Service worker: rejected vite-plugin-pwa (Workbox runtime and config for a policy of ~40 lines: precache everything built, cache-first assets, network-first `/` and `/learn` with the cached shell as fallback) and the earlier plan to add it. The cache name is a hash of the file list, so each release replaces the previous cache. Match calls use `ignoreVary` because `vite preview` and nginx can send `Vary: Origin`, which otherwise makes module requests miss the cache offline.
- (0.2.0) `/learn` as a route instead of a drawer: rejected a drawer because the guide is long-form reading with its own contents and deep links; a real `<a href>` route is linkable and works offline. nginx serves it as the app shell with 200; every other unknown path still returns a real 404.
- (0.2.0) Packet grid is built per setup (x ∈ [−12σ, extent + 10σ]) instead of reusing the stationary grid: the stationary grid is ~2 nm wide and the packet needs ~25σ of room, so sharing it would waste resolution or truncate the packet.
- (0.2.0) Sweeps use k·h ≤ 0.2 (the live view uses 0.1): 160 points stay under ~100 ms, still within ~0.5% of the reference.
