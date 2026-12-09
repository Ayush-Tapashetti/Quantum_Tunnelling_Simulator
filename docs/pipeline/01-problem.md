# 01 Problem & Guardrails

## Problem
Physics and CS students need to see how the wavefunction and the transmission and reflection probabilities change together as a barrier and a particle's energy change, because tunneling is taught as one static formula for one ideal barrier and existing tools are closed, slow or need a Python install, so the app solves the 1D time-independent Schrödinger scattering problem with the Finite Difference Method live in the browser and produces T, R, ψ(x), |ψ(x)|² and a cross-check against analytic and transfer-matrix results on every change.

## Core journey
1. Open the link (laptop or phone, no install) and pick a barrier shape: rectangular, double or field-tilted.
2. Drag barrier height V₀, width a and energy E and watch ψ(x), |ψ(x)|², V(x), T and R redraw live, with the classical prediction alongside.
3. Read the validation panel: FDM T and R against the analytic result (rectangular) and the transfer-matrix result (any shape), plus a live T + R ≈ 1 flux check.

## Personas & deployment
- p1: Undergraduate physics / CS student, intermediate (knows the Schrödinger equation, shaky on scattering), uses it while studying or doing an assignment, on a laptop or phone.
- p2: Instructor or demo evaluator, expert, uses it live in a lecture or project demo to show an effect and to check the numbers are right.
- Deployment: desktop-web (responsive, usable on phones)

## Deterministic vs model
| Capability | Owner (code / model) | Fallback if model fails |
|---|---|---|
| Build potential V(x) for each preset | code | n/a |
| Assemble complex tridiagonal FDM system with scattering boundary conditions | code | n/a |
| Solve system with the Thomas algorithm | code | n/a |
| Compute T and R independently from the solution (flux / amplitudes) | code | n/a |
| Analytic rectangular-barrier T (E < V₀, E = V₀, E > V₀) | code | n/a |
| Transfer-matrix T and R for piecewise-constant potentials | code | n/a |
| Classical prediction (T = 0 if E < V_max, else 1) | code | n/a |
| Flux conservation and FDM-vs-reference error | code | n/a |

Nothing is model-backed. Every output is physics a wrong answer would make a bug.

## Hard limits
- [hard] 100% client-side: no server, no backend API, no network calls after the page loads.
- [hard] TypeScript (strict) for all app code; no Python or notebook runtime.
- [hard] Correctness: |T + R − 1| < 1e-3 at the default grid, and FDM T within 1% (relative, or 1e-6 absolute when T is tiny) of the analytic rectangular result across the default slider ranges.
- [hard] The numerical method is visible: grid size, step h, stencil and boundary conditions are shown, not hidden.
- [soft] Solve + redraw under 50 ms per slider change at the default grid on a mid-range laptop; still usable (under 150 ms) on a mid-range phone.
- [soft] Works offline on reload (installable/cached) after the first visit.
- [soft] Units: electron mass, eV for energies, nm for lengths (switchable mass is P1).
- [soft] Containers allowed (static file server only); not required.
- [hard] No PII, no accounts, no analytics that phone home.

## Signals
| Signal | Value | Why |
|---|---|---|
| heavy_interactivity | true | The product is the live slider → plot loop. |
| realtime_required | false | Updates are local recomputation, no network push or presence. |
| offline_first | true | Must run with no internet after loading. |
| visual_polish | high | It is a teaching and demo tool; clarity of the plots is the point. |
| multi_user | false | Single person on their own device. |
| needs_identity | false | No per-user data; nothing to log in to. |
| seo_required | false | A course project shared by link, not a site meant to rank on Google. |
| containers_allowed | true | A static nginx image is fine if wanted; no hard dependency on it. |

## Assumptions
- Barrier presets for v1: rectangular, double rectangular, field-tilted (trapezoid / linear slope). Arbitrary user-drawn profiles are P1.
- Particle is an electron by default; energies in eV, lengths in nm.
- Scattering BCs: incoming + reflected plane wave on the left, transmitted only on the right, built into the first and last rows of the system.
- "Real time" means recompute on every slider input event, throttled to animation frames.
- seo_required is false; flip it in Step 1 if the simulator should also be a public, searchable teaching page.
