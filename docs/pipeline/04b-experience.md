# 04B Experience & Interaction Design

**User answers (2026-12-06):** first action = *live lab, already running*; feel = *hacker / terminal*; density = *balanced*; references = *shadcn, PhET, Awwwards TypeScript sites*.
**SEO:** off (`seo.mode = none`). One app route, `noindex`, no landing-page copy needed.

## Chosen model
**Primary: `workspace-split`.** A tiling-window-manager layout: one big *stage* (the plots) and resizable *panes* for the controls, the quantum-vs-classical readout, validation and method. The user's main job is **exploring**: change one thing, watch three things respond, compare against a reference. That is an inspector / master-detail workflow, not a dashboard you glance at.

**Supporting patterns:**
1. **Direct manipulation (PhET-style handles)** on the potential plot. You change the physics by grabbing the physics, not only through sliders.
2. **`command-first`**: a ⌘K palette and keyboard shortcuts for presets, parameters and panes. This fits the terminal feel and makes live demos fast.

## Signature interaction
> *As a student, I grab the glowing amber energy line on the V(x) plot and drag it down below the barrier top. The wave inside the barrier stops oscillating and starts decaying, the transmitted wave on the right shrinks but never vanishes, the big mono `T = 0.0417` readout counts down live, and the classical card snaps to `T = 0 · BLOCKED`. The quantum card keeps showing a non-zero T with a "tunneling" tag. Then I grab the barrier's right edge, drag it wider, and watch T fall exponentially.*

Handles on the V(x) plot:
- **E line** (amber, horizontal, full width): drag vertically → `energy_ev`.
- **Barrier top** (on each barrier plateau): drag vertically → `barrier_height_ev`.
- **Barrier right edge**: drag horizontally → `barrier_width_nm` (for `double`, a second handle on the gap → `well_width_nm`).
- **Tilt handle** (`tilted` only, the right corner of the barrier top): drag vertically → `bias_ev`.
- Each handle snaps to the slider step, shows a mono tooltip with its value (`E = 0.742 eV`), is keyboard focusable (Tab, then arrows; Shift+arrow = ×10 step), and has an ARIA slider role mirroring its slider.
- Crossing **E = V_max** fires one short pulse on the classical card and changes the regime tag. This is the "aha" moment.

## Layout (desktop ≥ 1024 px)
```
┌─ qts ── rect ▾ ──────────────────────────────── ⌘K  M  V  ? ─┐  top bar: preset switch, palette, pane toggles
├──────────────────────────────────────────┬───────────────────┤
│  STAGE                                    │  READOUT          │
│  ┌ V(x) + E line + Re ψ / Im ψ ────────┐  │  T  0.0417 ▮▯▯▯▯  │  big mono numbers + bar meters
│  │   handles: E, V0, width, tilt        │  │  R  0.9583 ▮▮▮▮▯  │
│  └──────────────────────────────────────┘  │  ── quantum ──    │
│  ┌ |ψ(x)|²  (shared x axis) ───────────┐  │  tunneling · T>0  │
│  │                                      │  │  ── classical ──  │
│  └──────────────────────────────────────┘  │  BLOCKED · T=0    │
├──────────────────────────────────────────┤───────────────────┤
│  CONTROLS  V0 ━━━●━━  a ━●━━━━  E ━━●━━━  │  VALIDATION  [V]  │  collapsible side pane
│  mass 1.00 mₑ   grid N 1204  h 0.005 nm   │  FDM | exact | TMM│
└──────────────────────────────────────────┴───────────────────┘
                                METHOD drawer [M] slides over the stage from the right:
                                stencil (KaTeX), boundary rows, live tridiagonal bands, solve 0.41 ms
```
- Panes are resizable (react-resizable-panels) and remembered in localStorage (wrapped in try/catch).
- **Balanced density:** stage + readout + controls always visible; validation open by default on desktop, collapsed on tablet; method is a drawer.
- **Tablet (640–1023 px):** readout moves above the controls; validation becomes a tab next to the readout.
- **Phone (< 640 px):** stage on top (both plots, at 55% of viewport height), readout strip under it, controls in a bottom sheet (Vaul) that stays peeked with the E slider visible. Validation and method open as full sheets. Handles get 44 px hit areas.

## Routes
| Path | Feature | Role | Indexable |
|---|---|---|---|
| `/` | FEAT-001…005 | the live lab (whole app) | false |
| `*` | — | real 404 from nginx (Step 8); SPA shows a terminal-style "no such path" with a link to `/` | false |

P1 shareable state uses **query params** (`/?preset=double&E=0.74&V0=1&a=0.5&w=1`), not hash URLs (Step 4: history routing only).

## Visual system
- **Theme:** dark only. Base `#0a0f14`, pane `#0e161d`, pane border `#1c2a33`, a faint 8 px dotted grid on the stage background (the oscilloscope feel).
- **Type:** JetBrains Mono everywhere (self-hosted). Numbers use `tabular-nums`. Big readout at 40/48 px; labels 11 px uppercase with letter-spacing.
- **Series colours** (each also has a distinct line style so colour-blind users can tell them apart):
  - Re ψ: cyan `#22d3ee`, solid
  - Im ψ: violet `#a78bfa`, dashed
  - |ψ|²: emerald `#34d399`, filled at 18% opacity
  - V(x): slate `#64748b`, stepped fill at 30%
  - E line: amber `#fbbf24`, 2 px, glow on hover or drag
- **Status:** pass emerald, warn amber, fail rose `#fb7185`, always paired with a text label (`PASS`, `WARN`, `FAIL`).
- **Awwwards influence (taken as ideas, not copied):** oversized mono numerals as the hero, thin 1 px rules, restrained colour with one accent per meaning, and micro-motion on state change only.
- **shadcn influence:** Radix-based primitives restyled to the tokens; no default shadcn grey look.

## Motion & feedback rules
- Motion level **subtle**. Plots update in place every animation frame (uPlot `setData`, no transitions on data).
- Readout numbers tween over 120 ms (Motion), and snap instantly while dragging so they never lag the plot.
- Regime change (tunneling ↔ over-barrier ↔ no channel): a 200 ms border pulse on the classical card plus a tag swap.
- Validation status change: the badge colour fades over 150 ms.
- `prefers-reduced-motion`: no tweens, pulses or glow; instant updates.
- Errors (`GridTooLarge`, `InvalidParams`, `SingularSystem`) appear inline in the controls pane as a rose mono line, e.g. `ERR GridTooLarge: width × energy needs N > 20000, reduce a`. The last good plot stays visible and dimmed. No toasts.
- Solve time is shown live in the Method drawer and the status bar (`solve 0.41 ms · N 1204`).
- No spinners: the solve is synchronous and under one frame.

## Keyboard
| Key | Action |
|---|---|
| ⌘K / Ctrl K | command palette (presets, jump to a parameter, toggle panes, reset) |
| 1 / 2 / 3 | rect / double / tilted |
| E, H, W | focus the energy, height or width slider |
| ← → (Shift ×10) | nudge the focused slider or handle |
| V / M | toggle validation pane / method drawer |
| R | reset preset defaults |
| ? | shortcut sheet |

## Accessibility
- WCAG AA contrast on all text (mono 11 px labels use `#94a3b8` or lighter on `#0e161d`).
- Every handle has a mirrored slider with a label, value text and unit (`aria-valuetext="0.742 electron-volts"`).
- The plots have an `aria-describedby` live summary that updates at most once per second: "Transmission 4.2 percent, tunneling regime".
- Full keyboard path through the core journey; visible focus ring (cyan, 2 px).
- Colour is never the only signal (line styles plus text status).

## Component sources (licences checked against each package's npm registry `license` field on 2026-12-06; the LICENSE files are re-checked into `vendor.lock.json` in 6C)
| Component | Source | Licence | Used for |
|---|---|---|---|
| Slider, Tabs, Tooltip, Toggle Group, Collapsible, Command, Drawer, Badge (copy-paste) | shadcn/ui — https://ui.shadcn.com | MIT | restyled primitives |
| Slider, Tabs, Tooltip, ToggleGroup, Collapsible | Radix Primitives — https://www.radix-ui.com/primitives | MIT | accessible behaviour under shadcn |
| PanelGroup, Panel, PanelResizeHandle | react-resizable-panels — https://github.com/bvaughn/react-resizable-panels | MIT | tiling workspace |
| Command palette | cmdk — https://cmdk.paco.me | MIT | ⌘K |
| Drawer (bottom sheet) | Vaul — https://vaul.emilkowalski.com | MIT | phone controls and sheets |
| `m`, `LazyMotion`, `animate` | Motion — https://motion.dev | MIT | number tweens, pulses |
| uPlot | https://github.com/leeoniya/uPlot | MIT | plots + drag handles via hooks |
| KaTeX | https://katex.org | MIT | stencil and boundary equations |
| Lucide icons | https://lucide.dev | ISC | top bar and pane icons |

Rejected: React Bits (licence is not on the allowlist; avoided), Aceternity and Magic UI effect components (heavy and decorative; the waves are the visual), Recharts / Tremor (SVG, too slow for per-frame redraw).
Font: JetBrains Mono, SIL OFL 1.1 (a font licence; self-hosted via @fontsource).

**Bundle budget:** 500 kB gzipped initial JS (`experimental`). Estimated about 240 kB: React ~60, KaTeX ~75 (loaded lazily with the Method drawer, so ~165 kB initial), uPlot ~20, Motion with LazyMotion ~20, Radix/shadcn ~20, cmdk + Vaul + panels ~15, zustand + app ~30.

## Anti-template check
- **Second best:** `dashboard`. It lost because dashboards are for glancing at many independent numbers; here every number is causally tied to one drag, so the layout must keep the cause (the handle) and the effects (ψ, T, classical) in one eyeline.
- **Wrong for this problem:** a submit-button form ("enter V₀, a, E → Calculate"). It breaks the continuous cause-and-effect loop that is the whole teaching point.
- **Not in any template:** dragging the energy line and barrier geometry directly on the potential plot while ψ, T and the classical verdict update live, with an independent analytic/TMM cross-check badge reacting in the same frame.

## 0.2.0 additions (views, Learn route)
- **View tabs** under the top bar: Lab, T(E), T(a), Packet, Converge. They swap the stage; the controls, readout and validation panes stay put, so every view responds to the same sliders and handles. T(E)/T(a) are also click-or-drag targets for E or a.
- **Right of the tabs:** PNG, CSV, copy link, and a *Learn* link. On narrow screens the row wraps instead of scrolling.
- **Draw preset (key 4):** up to six layers. Each layer has a draggable plateau (height) and edge tab (width) on the plot, plus sliders in the controls pane.
- **Particle control** in the controls pane: Electron / Proton / Alpha and a log mass slider.
- **`/learn`** is its own full-page route (not a drawer): sticky contents, 15 concept sections in the order the app uses them, three live demos (decay inside a barrier, Thomas step-through, grid resolution), "▶" links that reopen the lab with the right setup, and a filterable glossary. Same dark/mono tokens as the lab; KaTeX is bundled so equations render offline.
- Motion: the packet animation is the only continuous animation; with `prefers-reduced-motion` it starts paused and can be stepped.
