# 02 Scope

No backend: "routes" below are in-browser module boundaries (`LOCAL module.fn`) plus the single UI route `/`. Steps 5A–5D will likely be marked `skipped` in Step 4.

## P0 (max 5 product features)
| ID | Feature | Persona | Acceptance check | Interactivity |
|---|---|---|---|---|
| FEAT-001 | FDM scattering solver | p1, p2 | For a rectangular barrier (V₀ = 1 eV, a = 1 nm, electron) over E ∈ [0.05, 3] eV, FDM T is within 1% (or 1e-6 abs) of the analytic T and \|T + R − 1\| < 1e-3 at the default grid | none |
| FEAT-002 | Live tunneling lab (sliders → ψ, \|ψ\|², V plots) | p1 | Moving any of V₀, a, E re-solves and redraws ψ (Re/Im), \|ψ\|² and V(x) with no page reload; solve + render < 50 ms at default grid (benchmark script) | experimental |
| FEAT-003 | Barrier presets beyond the textbook | p1, p2 | Rectangular, double and field-tilted presets each produce a V(x) matching their parameters; double barrier shows a resonance with T > 0.9 at a resonance energy found by sweep | high |
| FEAT-004 | Quantum vs classical panel | p1 | For E < V_max the classical card shows T = 0 / R = 1 while the quantum card shows the FDM T > 0; for E > V_max classical T = 1 and quantum T < 1 is shown with over-barrier reflection noted | high |
| FEAT-005 | Live validation panel | p2 | Panel shows FDM, analytic (rectangular only) and transfer-matrix T and R with relative error and T + R, colour-coded against the 1e-3 / 1% tolerances, updating on every change | high |

## P1 (built in 0.2.0, user request 2026-12-06)
| ID | Feature | Acceptance check |
|---|---|---|
| FEAT-006 | T(E) and T(a) sweep charts, log-scale T | 40 FDM points of T(E) within 1% of analytic; log T plots down to 1e-20 |
| FEAT-007 | Custom layered potential editor (≤ 6 layers) | single slab within 0.5% of analytic; 3 layers within 1% of the transfer matrix |
| FEAT-008 | Grid convergence view (error vs h, log-log) | fitted order 1.6–2.4 (measured 1.91) |
| FEAT-009 | Particle presets and mass slider | T falls monotonically with mass; proton 1836.15267, alpha 7294.29954 |
| FEAT-010 | Installable offline PWA (service worker) | reload with the network off still shows the lab and `/learn` |
| FEAT-011 | Shareable URL state (query params, not hash) | lossless round trip; hostile values clamped |
| FEAT-012 | Wavepacket animation (Crank–Nicolson) | norm stays 1 to 1e-6; transmitted fraction within 0.03 of stationary T |
| FEAT-013 | Export PNG and CSV | CSV has the documented header and > 100 rows; PNG downloads |
| FEAT-014 | Learn page (`/learn`, separate route) | one h1, 15 concept sections, ≥ 25 glossary terms, works offline |

The P0 cap (5) is unchanged: these are P1.

## Infrastructure (conditional)
- FEAT-AUTH: cut because there is no per-user data; single-user, no-login tool.
- FEAT-SEO: cut because it is shared by link as a course project, not meant to rank on search.

## Differentiators
| ID | Name | Why it matters here | How it is demonstrated |
|---|---|---|---|
| DIFF-001 | Triple cross-check engine | Students and evaluators can trust the numbers: FDM is checked against an independent analytic solution and an independent transfer-matrix solver, with flux conservation, every time. | Live validation panel + a Vitest suite sweeping E, V₀, a and printing a tolerance table |
| DIFF-002 | Glass-box method | Existing simulators hide the numerics; this one shows grid N, step h, the tridiagonal stencil, the boundary rows and the solve time. | "Method" drawer in the UI with the live matrix bands and BC rows |
| DIFF-003 | Sub-frame O(N) solve, zero install | Thomas algorithm keeps N in the thousands under a few ms, so interaction feels instant on any device from one link with no server. | `bench` script reporting median solve time for N = 1k / 4k / 16k, plus a live timing readout |

## Cut list
- FEAT-AUTH: no identity needed (single-user / public / demo)
- FEAT-SEO: not meant to be found through search
- Backend / server-side solving: violates the client-only hard limit.
- Python / Jupyter notebook version: needs install, too slow for live exploration.
- 2D / 3D tunneling: out of scope for a 1D course project; a different numerical problem.
- Cloud save / user accounts: nothing to persist per user.
- Dense matrix or generic linear-algebra library: Thomas algorithm is O(N) and transparent.

## Traceability
| Feature | Entities | Routes |
|---|---|---|
| FEAT-001 | Grid, Potential, SimulationParams, Solution | LOCAL solver.solveFdm |
| FEAT-002 | SimulationParams, Solution, PlotSeries | UI /, LOCAL solver.solveFdm |
| FEAT-003 | Potential, BarrierPreset | LOCAL potentials.build |
| FEAT-004 | Solution, ClassicalPrediction | LOCAL classical.predict |
| FEAT-005 | Solution, ValidationResult | LOCAL reference.analyticRect, LOCAL reference.transferMatrix, LOCAL validation.compare |
