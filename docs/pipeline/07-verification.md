# 07 Verification

Generated 2026-12-07 (0.2.0) by `node scripts/run-verification.mjs` (reports in `reports/verification-07a..07h.json`). Node v22, Vitest 5.1 with `fetch` blocked, Chromium for the e2e run.

## Sub-gates
| Id | Result | Notes |
|---|---|---|
| 07a types | pass | `tsc --noEmit`, strict |
| 07b lint + format | pass | eslint 9 + jsx-a11y + react-hooks, prettier check |
| 07c unit tests | pass | 43 tests, network blocked (`vitest.setup.ts`) |
| 07d schema/migrations | not applicable | no database |
| 07e API contract | not applicable | no backend, 5D/6A skipped |
| 07f build + budget | pass | initial JS 171.0 kB gzip of 500 kB (Learn page and KaTeX are lazy chunks); no external assets |
| 07g evals, offline, secrets | pass | tolerance sweep eval; no network APIs; no secrets. Fallback and PII masking not applicable (nothing model-backed, no PII) |
| 07h SEO | pass (noindex only) | SEO is off; checks that every response is `noindex` by default |
| e2e (Playwright) | pass, run inside gate 06c | 12 tests, needs `PW_CHROMIUM` here; not part of `run-verification` |

## P0 traceability
| Feature | Acceptance check | Proven by | Status |
|---|---|---|---|
| FEAT-001 | Rectangular V₀=1, a=1, E∈[0.05,3]: T within 1% (or 1e-6) of analytic and flux < 1e-3 | `physics.spec.ts` "V₀=1 eV, a=1 nm…" (120 energies) and "holds across the default slider ranges" (400 cases); `npm run eval` sweep | pass. Worst error vs analytic 0.048%, worst flux 1.4e-14 |
| FEAT-002 | Sliders/handles redraw ψ, \|ψ\|², V without reload | `e2e/lab.spec.ts` keyboard and mouse-drag tests | pass |
| FEAT-002 | solve + render < 50 ms at default grid | `npm run bench`: solve 0.06 ms (pipeline, N=521), Thomas 0.42 ms at N=16 000 | **partial**: solve time measured; canvas render time is not measured by a test |
| FEAT-003 | Each preset's V(x) matches its parameters | `physics.spec.ts` "V(x) matches the preset parameters", "cell-averaged potential conserves ∫V dx" | pass |
| FEAT-003 | Double barrier resonance T > 0.9 | `physics.spec.ts` "double barrier has a resonance…" | pass |
| FEAT-004 | E < V_max: classical T=0, quantum T>0 | `physics.spec.ts` "blocks below the barrier top…"; e2e shows `T = 0` | pass |
| FEAT-004 | E > V_max: classical T=1, quantum T<1 | `physics.spec.ts` "passes above the barrier…"; e2e flips to `T = 1` | pass |
| FEAT-005 | Panel shows FDM, analytic, TMM, errors, T+R, colour-coded | `pipeline.spec.ts`, `compareValidation` tests (pass/warn/fail/flux), e2e checks `PASS` badge | pass |
| FEAT-005 | Flags red when flux ≥ 1e-3 or error ≥ 1% | `physics.spec.ts` "fails when an error exceeds 1 %", "fails on flux error" | pass (logic); the red styling itself is not asserted |

## P1 traceability (0.2.0)
| Feature | Acceptance check | Proven by | Status |
|---|---|---|---|
| FEAT-006 sweeps | 40 FDM points of T(E) within 1% of analytic; grid-too-large points skipped | `p1.spec.ts` "T(E) follows the analytic curve", "marks points…null"; e2e view tabs | pass |
| FEAT-007 custom layers | slab = analytic within 0.5%; 3 layers = TMM within 1%, flux < 1e-9 | `p1.spec.ts` custom layers (4 tests); e2e add/remove layers | pass (plot-handle dragging for layers is not covered by e2e) |
| FEAT-008 convergence | fitted order 1.6–2.4 | `p1.spec.ts`; e2e reads the fitted order from the page; measured 1.91 | pass |
| FEAT-009 particles | T falls with mass | `p1.spec.ts` "heavier particles tunnel less"; e2e proton preset | pass |
| FEAT-010 offline PWA | reload offline shows lab and /learn | e2e "works offline after the first load"; manual run through real nginx (200 for `/`, `/learn`, `/sw.js`; offline reload of both; 0 CSP violations) | pass in Chromium; install prompt and other browsers not tested |
| FEAT-011 URL state | lossless round trip; hostile values clamped | `p1.spec.ts` share state (4 tests); e2e hydrate + clamp + address-bar follow | pass |
| FEAT-012 wavepacket | norm 1 ± 1e-6; transmitted within 0.03 of stationary T | `p1.spec.ts` (4 tests): total 0.999999999, right 0.79322 vs T 0.79297; e2e runs a packet to the end | pass. Heavy particles (proton 2 241 nodes, alpha 3 011) run; masses needing > 6 000 nodes are refused with a message |
| FEAT-013 export | CSV header and rows; PNG downloads | e2e downloads both; `toCsv` unit test | pass (PNG content not inspected beyond the download) |
| FEAT-014 Learn | one h1, 15 sections, ≥ 25 terms, offline | e2e Learn test (route, demo step, glossary filter, back link); offline test | pass. Physics text was reviewed by hand, not by a domain expert |

## Differentiators
| Id | Proven by | Status |
|---|---|---|
| DIFF-001 triple cross-check | analytic vs TMM agree to 1e-9 (`physics.spec.ts`); `reports/sweep-tolerance.json` | pass. Worst FDM vs TMM: rect 0.048%, double 0.45%, tilted 0.046% (2 400 cases) |
| DIFF-002 glass-box method | Method drawer; e2e opens it (`M`) | pass (presence); content accuracy reviewed by eye only |
| DIFF-003 fast O(N) solve | `reports/bench.json` | pass: 0.04 / 0.15 / 0.42 ms at N = 1k / 4k / 16k |

## Other evidence
- Thomas solver vs a residual check on 20 random complex systems; pivot stays off zero (`physics.spec.ts`).
- 150 seeded random parameter sets across all presets: 0 ≤ T,R ≤ 1 and |T+R−1| < 1e-3.
- Thick-barrier overflow guards for both analytic and TMM.
- Layout checked by screenshot at 1400, 820, 390 and 320 px: no horizontal scroll.

## Known gaps
- Canvas render time is not measured (see FEAT-002).
- No automated axe-core accessibility audit was run; jsx-a11y lint passes and handles have ARIA slider semantics.
- The T + R = 1 check is satisfied by construction to rounding (discrete boundary wavenumber); accuracy rests on the analytic and TMM comparisons.
- The tilted preset's reference is a 400-step staircase, not an exact solution.
- Only desktop Chromium was tested; no Firefox/Safari run.
- The tolerance sweep (`npm run eval`) covers rect, double and tilted; the custom preset is covered by unit tests only.
- Wavepacket results are checked against the stationary T and for norm conservation, not against an independent time-dependent solver.
- Packet frame rate and the sweep cost while dragging were not benchmarked in a browser (a full 2 184-step packet run is ~78 ms of compute).

.
