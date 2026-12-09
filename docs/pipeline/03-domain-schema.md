# 03 Domain & Schema

**Nature of the domain.** The app runs entirely in the browser and keeps no data between sessions. Every entity is an immutable in-memory value object, recomputed from `SimulationParams` on each change. There is no database, so there are **no indexes**. A "relation" means "derived from": dropping the parent drops the child, which is why every relation is `cascade`.

**ID strategy:** `key` (a string) instead of a generated UUID. Each value is identified by a deterministic hash of its inputs (for example `paramsKey = hash(preset, V0, a, E, mass, h)`). That makes caching and memoisation trivial and keeps identity reproducible. One rule applies everywhere.

**Units:** energy in eV, length in nm, mass in electron masses (m_e). The constant is ħ²/(2m_e) = 0.0380998 eV·nm². Every number is IEEE-754 double. A complex array is stored as two parallel `Float64Array`s (`re`, `im`) for speed. "Money"-style integer precision does not apply here: double precision is required, and accuracy is set by tolerances (Step 1 hard limits).

## Entities

### BarrierPreset
| Field | Type | Null | Notes |
|---|---|---|---|
| key | string | no | PK: `rect` \| `double` \| `tilted` |
| label | string | no | UI name |
| param_schema | ParamSpec[] | no | name, unit, min, max, step, default for each shape-specific parameter |
| has_analytic | bool | no | true only for `rect` |
| piecewise_constant | bool | no | true for `rect`, `double`; tilted is approximated by a staircase in TMM |
Indexes: none (3 static records, looked up by key).

### SimulationParams
| Field | Type | Null | Notes |
|---|---|---|---|
| key | string | no | PK: hash of every field below |
| preset_key | string | no | FK → BarrierPreset.key |
| energy_ev | float64 | no | E > 0 |
| barrier_height_ev | float64 | no | V₀ ≥ 0 |
| barrier_width_nm | float64 | no | a > 0 (for `double`: width of each barrier) |
| well_width_nm | float64 | yes | `double` only: gap between barriers (> 0) |
| bias_ev | float64 | yes | `tilted` only: potential drop across the barrier; the right lead sits at −bias_ev |
| mass_ratio | float64 | no | m/m_e, default 1 |
| lead_padding_nm | float64 | no | free region on each side, default 1.0 |

### Grid
| Field | Type | Null | Notes |
|---|---|---|---|
| key | string | no | PK |
| params_key | string | no | FK → SimulationParams.key |
| x_min_nm, x_max_nm | float64 | no | domain bounds |
| n_points | int | no | 200 ≤ N ≤ 20 000 |
| h_nm | float64 | no | h = min(0.005 nm, 0.1 / k_max); see `makeGrid` |
| points_per_wavelength | float64 | no | 2π / (k_max·h), shown in the Method drawer |

### Potential
| Field | Type | Null | Notes |
|---|---|---|---|
| key | string | no | PK |
| params_key | string | no | FK → SimulationParams.key |
| v_ev | Float64Array | no | V(x_j) at every grid node |
| v_left_ev | float64 | no | left lead, always 0 |
| v_right_ev | float64 | no | right lead (0, or −bias for `tilted`) |
| v_max_ev | float64 | no | used by the classical prediction |
| segments | Segment[] | no | piecewise-constant description {x0, x1, v} for TMM (staircase of M = 400 slices for `tilted`) |

### Solution
| Field | Type | Null | Notes |
|---|---|---|---|
| key | string | no | PK = params_key |
| params_key | string | no | FK → SimulationParams.key |
| psi_re, psi_im | Float64Array | no | ψ(x_j), normalised to incident amplitude 1 |
| prob_density | Float64Array | no | \|ψ\|² |
| r_re, r_im | float64 | no | reflection amplitude r |
| t_re, t_im | float64 | no | transmission amplitude t |
| transmission | float64 | no | T ∈ [0, 1] |
| reflection | float64 | no | R ∈ [0, 1] |
| flux_error | float64 | no | \|T + R − 1\| |
| solve_ms | float64 | no | Thomas solve time (DIFF-003) |
| min_pivot_abs | float64 | no | smallest \|pivot\| seen in Thomas (stability readout) |

### PlotSeries
| Field | Type | Null | Notes |
|---|---|---|---|
| key | string | no | PK = solution key + decimation level |
| solution_key | string | no | FK → Solution.key |
| x | Float64Array | no | decimated to at most 1 500 points for drawing |
| psi_re, psi_im, prob_density, v | Float64Array | no | same length as x |
| energy_line_ev | float64 | no | horizontal E line drawn over V(x) |

### ClassicalPrediction
| Field | Type | Null | Notes |
|---|---|---|---|
| key | string | no | PK = params_key |
| params_key | string | no | FK → SimulationParams.key |
| transmission | float64 | no | 1 if E > V_max (and E > V_right), else 0 |
| reflection | float64 | no | 1 − transmission |
| regime | enum | no | `tunneling` (E < V_max) \| `over_barrier` \| `no_channel` (E ≤ V_right) |

### ValidationResult
| Field | Type | Null | Notes |
|---|---|---|---|
| key | string | no | PK = params_key |
| params_key | string | no | FK → SimulationParams.key |
| fdm_t, fdm_r | float64 | no | from Solution |
| analytic_t | float64 | yes | `rect` only |
| tmm_t, tmm_r | float64 | no | transfer-matrix reference |
| err_vs_analytic | float64 | yes | relative error (absolute when reference < 1e-4) |
| err_vs_tmm | float64 | no | same metric |
| flux_error | float64 | no | from Solution |
| status | enum | no | `pass` \| `warn` \| `fail` (see `compareValidation`) |
| tolerances | {flux: 1e-3, rel: 0.01, abs: 1e-6} | no | taken from Step 1 hard limits |

## ER diagram
```mermaid
erDiagram
  BarrierPreset ||--o{ SimulationParams : shapes
  SimulationParams ||--|| Grid : discretised_by
  SimulationParams ||--|| Potential : builds
  SimulationParams ||--|| Solution : solved_into
  SimulationParams ||--|| ClassicalPrediction : predicts
  Solution ||--o{ PlotSeries : drawn_as
  Solution ||--|| ValidationResult : checked_by
  Potential ||--|| ValidationResult : references_from
```

## State machines
None. No entity has a lifecycle: every value is recomputed synchronously from the current `SimulationParams` (O(N), a few ms). The UI's "solving / ready" indicator is a rendering detail and belongs in Step 4B, not the domain. If the P1 wavepacket animation is ever built, a `Playback` machine (`idle → playing ⇄ paused → idle`) gets added then.

## Domain function contracts
Every function is pure: no DOM, no clock (timings come from an injected `now: () => number`), no randomness, no I/O.

- `makeGrid(p: SimulationParams, opts?: {h_max?: number, n_max?: number}) -> Grid`
  Domain = [−padding, extent(p) + padding]. k_max = sqrt(max(E − V_min, V_max − E)·m/0.0381). h = min(h_max = 0.005, 0.1/k_max). Throws `GridTooLarge` if N > n_max (20 000). Invariant: kh ≤ 0.1 ⇒ FDM phase error ≲ 0.1%.
- `buildPotential(p: SimulationParams, g: Grid) -> Potential`
  rect: V₀ on [0, a]. double: V₀ on [0, a] ∪ [a + w, 2a + w]. tilted: V(x) = V₀ − bias·x/a on [0, a], with the right lead at −bias. Throws `InvalidParams` (a ≤ 0, V₀ < 0, w ≤ 0 for double, mass ≤ 0). Invariant: v_left = 0, `segments` cover the barrier region exactly.
- `discreteWavenumber(energy_ev: number, v_lead_ev: number, h: number, mass: number) -> {q: number, propagating: boolean}`
  Solves cos(qh) = 1 − (E − V)h²·m/(2·0.0381) so the discrete plane wave satisfies the discrete equation exactly. propagating = false when E ≤ V_lead.
- `assembleSystem(g: Grid, pot: Potential, p: SimulationParams) -> TriSystem{a, b, c: ComplexArray, rhs: ComplexArray}`
  Interior: −α(ψ_{j−1} − 2ψ_j + ψ_{j+1})/h² + V_jψ_j = Eψ_j, with α = 0.0381/m. Left row uses ψ_{−1} = e^{iq_L h}ψ_0 − 2i sin(q_L h) (incident amplitude 1), which puts a source on rhs[0]. Right row uses ψ_{N} = e^{iq_R h}ψ_{N−1} (outgoing only). Evanescent right lead (E ≤ V_R): q_R = iκ_R, decaying.
- `thomasSolve(sys: TriSystem) -> {psi: ComplexArray, min_pivot_abs: number}`
  Complex Thomas algorithm in O(N). Throws `SingularSystem` when \|pivot\| < 1e-14.
- `extractCoefficients(psi: ComplexArray, g: Grid, q_L: number, q_R: {q, propagating}) -> {r, t: Complex, T, R: number}`
  r = ψ_0 − 1. t = ψ_{N−1}·e^{−iq_R x_{N−1}}. R = \|r\|². T = (sin q_R h / sin q_L h)·\|t\|² (discrete group velocity ratio), and T = 0 when the right lead is not propagating. T and R come from different nodes, so T + R ≈ 1 is a genuine independent check.
- `solveFdm(p: SimulationParams, now?: () => number) -> Solution`
  Composes the five functions above. Invariant: flux_error < 1e-3 at the default grid.
- `analyticRectT(energy_ev: number, v0_ev: number, a_nm: number, mass: number) -> number`
  E < V₀: 1/(1 + V₀² sinh²(κa)/(4E(V₀ − E))). E = V₀ (within 1e-9): 1/(1 + mV₀a²/(4·0.0381)). E > V₀: sin² form. Throws `InvalidParams` for E ≤ 0. Guards sinh overflow by switching to the asymptotic form when κa > 300.
- `transferMatrix(segments: Segment[], energy_ev: number, v_left: number, v_right: number, mass: number) -> {T: number, R: number}`
  Continuum TMM, 2×2 per interface, complex k (evanescent regions handled). Uses scattering-matrix / log-safe composition to avoid overflow for thick barriers. Independent of the FDM code path.
- `classicalPredict(p: SimulationParams, pot: Potential) -> ClassicalPrediction`
- `compareValidation(sol: Solution, refs: {analytic_t?: number, tmm: {T, R}}, tol: Tolerances) -> ValidationResult`
  err = \|fdm − ref\| / ref when ref ≥ 1e-4, otherwise the absolute difference. status = `fail` if flux ≥ 1e-3 or err > rel (or abs); `warn` if more than half of a limit is used; else `pass`. Tilted is judged by the same rule; `reference_kind: staircase` labels its reference instead of forcing a warn (measured staircase error ≤ 0.05%).
- `toPlotSeries(sol: Solution, g: Grid, pot: Potential, maxPoints = 1500) -> PlotSeries`
  Min/max-preserving decimation so peaks of \|ψ\|² are never dropped.
- `sweepTransmission(p: SimulationParams, field: 'energy_ev' | 'barrier_width_nm', range: [number, number], n: number) -> {x: number[], T: number[]}`
  Used for the FEAT-003 resonance acceptance test (and the P1 T(E) chart).

Named errors: `InvalidParams`, `GridTooLarge`, `SingularSystem`. E ≤ V_right is **not** an error: it returns T = 0, R = 1, regime `no_channel`.

## Traceability
| Feature / differentiator | Entities | Functions |
|---|---|---|
| FEAT-001 FDM solver | Grid, Potential, SimulationParams, Solution | makeGrid, buildPotential, discreteWavenumber, assembleSystem, thomasSolve, extractCoefficients, solveFdm |
| FEAT-002 Live lab | SimulationParams, Solution, PlotSeries | solveFdm, toPlotSeries |
| FEAT-003 Presets | BarrierPreset, Potential | buildPotential, sweepTransmission |
| FEAT-004 Quantum vs classical | Solution, ClassicalPrediction | classicalPredict |
| FEAT-005 Validation | Solution, ValidationResult | analyticRectT, transferMatrix, compareValidation |
| DIFF-001 Triple cross-check | ValidationResult | analyticRectT, transferMatrix, compareValidation |
| DIFF-002 Glass-box method | Grid, Solution | assembleSystem (exposes bands and boundary rows), makeGrid |
| DIFF-003 Sub-frame solve | Solution (solve_ms, min_pivot_abs) | thomasSolve, solveFdm |

## 0.2.0 additions (P1: FEAT-006 … FEAT-014)
New or changed shapes (all in `frontend/src/domain/`, still pure):
- `PresetKey` gains `custom`. `SimulationParams.layers: Layer[]` (`Layer = {w: nm, v: eV}`, 1–6 layers, w 0.05–1.2, v 0–3). For `custom`, `barrier_width_nm = Σw` and `barrier_height_ev = max v` are derived by `makeParams`; the layers are part of `params.key`.
- `paramsWith(p, patch)` rebuilds derived fields; `PARTICLES` (electron 1, proton 1836.15267, alpha 7294.29954) and `MASS_RANGE` (0.05–10 000).
- `sweepStudy(p, field, range, n) -> {x, fdm: (number|null)[], ref}` uses a coarser grid (k·h ≤ 0.2); points that need more than 20 000 nodes are `null`. For `custom`, a width sweep scales every layer. `referenceT(p)` is the closed form for the rectangle and the transfer matrix otherwise.
- `convergenceStudy(p, khList?) -> {points, t_ref, order}`: re-solves with k·h from 0.8 to 0.03 and fits log(err) against log(h). Measured order 1.91 for the default rectangle.
- Wavepacket: `makePacketSetup(p, sigmaK0 = 8)`, `initialPacket`, `stepPacket(setup, psi, steps)`, `packetProbabilities`. Crank–Nicolson, units eV·nm·fs (ħ = 0.6582119569 eV·fs), σ = σk0/k₀, domain [−12σ, extent + 10σ], k_max·h ≈ 0.2, Δt = h/(2v_g), Dirichlet walls just outside the grid, at most 6 000 nodes (`GridTooLarge` otherwise). `stepPacket` mutates ψ in place and uses scratch space owned by the setup, so it is deterministic but not referentially pure.
- `encodeShareState` / `decodeShareState` / `paramsFromShare`: query string keys `p, E, V, a, w, b, m, L, v`. Decoding clamps every value to the schema and caps layers at 6, so a hand-edited URL cannot reach the solver with unphysical input.
- `toCsv(columns)`: header row, blanks for null/NaN, short columns padded.

| Feature | Entities | Functions |
|---|---|---|
| FEAT-006 sweeps | SimulationParams, Solution | sweepStudy, referenceT |
| FEAT-007 custom layers | Layer, SimulationParams, Potential | makeParams, buildPotential, staircaseSegments |
| FEAT-008 convergence | ConvergenceStudy | convergenceStudy |
| FEAT-009 particles | SimulationParams | makeParams (mass_ratio) |
| FEAT-011 URL state | ShareState | encodeShareState, decodeShareState |
| FEAT-012 wavepacket | PacketSetup | makePacketSetup, initialPacket, stepPacket, packetProbabilities |
| FEAT-013 export | PlotSeries | toCsv |
