<div align="center">

# Quantum Tunneling Simulator

**A live 1D quantum-tunneling lab in your browser: drag a barrier, watch ψ, T and R update, and see every answer checked against two independent solvers.**

![Node](https://img.shields.io/badge/node-%3E%3D22.12-brightgreen?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square)
![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)
![Version](https://img.shields.io/badge/version-0.2.0-informational?style=flat-square)

[Quickstart](#quickstart) · [Usage](#usage) · [How it is checked](#how-it-is-checked) · [Learn page](#the-learn-page) · [Development](#development)

<img src="docs/img/lab.png" alt="The lab with an electron at 0.5 eV hitting a 1 eV, 0.6 nm barrier: wavefunction and probability density plots, T = 0.0505, the classical verdict 'blocked', and a passing validation panel" width="820">

</div>

## Why Quantum Tunneling Simulator

Most tunneling demos are either a fixed animation or a Jupyter notebook you have to install, run and re-run for every parameter. Neither lets you *feel* how fast T collapses when a barrier gets a few tenths of a nanometre thicker, and neither shows whether the numbers can be trusted.

This app solves the time-independent Schrödinger equation with finite differences on every slider tick (the solve takes well under a millisecond at the default grid), shows the quantum and classical predictions side by side, and cross-checks each result against the closed-form answer and a transfer-matrix solver. It is fully client-side: no server, no install, and it keeps working offline after the first load.

## Features

- **Live lab**: drag the energy line, barrier plateau and edges directly on the potential plot; Re ψ, Im ψ and |ψ|² redraw as you move.
- **Quantum vs classical**: the classical card says T = 0 below the barrier top and T = 1 above it; the quantum card shows tunneling and over-barrier reflection.
- **Triple cross-check**: every solution is compared with the analytic rectangular-barrier formula and a transfer-matrix solver, plus a live |T + R − 1| flux check.
- **Four potentials**: rectangular, double barrier, field-tilted barrier, and a drawn potential of up to six layers.
- **T(E) and T(a) sweeps**: transmission against energy or width on linear or log axes, next to the reference curve and the classical step.
- **Grid convergence view**: error against grid step on log-log axes with the fitted order (about 1.9 for the default case).
- **Wavepacket animation**: a Gaussian packet evolved with Crank–Nicolson; reflected, inside and transmitted probability are shown live.
- **Particles**: electron, proton and alpha presets, or any mass from 0.05 to 10 000 electron masses.
- **Share and export**: the whole setup lives in the URL's query string; export the plot as PNG or the values as CSV.
- **Glass-box method**: a drawer shows the grid, the tridiagonal stencil, the boundary rows and the solve time.
- **Learn page**: a separate `/learn` route that explains every concept the app uses, with live demos.
- **Offline**: a service worker caches the app so a reload works with no network.

## Table of Contents

<!-- toc:start -->
- [Why Quantum Tunneling Simulator](#why-quantum-tunneling-simulator)
- [Features](#features)
- [Quickstart](#quickstart)
  - [Prerequisites](#prerequisites)
  - [Run it](#run-it)
- [Usage](#usage)
  - [Explore the lab](#explore-the-lab)
  - [Share a setup](#share-a-setup)
  - [The sweep, packet and convergence views](#the-sweep-packet-and-convergence-views)
  - [The Learn page](#the-learn-page)
- [Configuration](#configuration)
- [Architecture](#architecture)
- [How it is checked](#how-it-is-checked)
- [Project structure](#project-structure)
- [Development](#development)
- [Roadmap](#roadmap)
- [FAQ](#faq)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)
- [Acknowledgements](#acknowledgements)
<!-- toc:end -->

## Quickstart

### Prerequisites

- Node.js 22.12 or newer and npm
- Optional: Docker with Compose v2, for the nginx container

### Run it

```bash
cd frontend
npm ci
npm run dev
```

Open <http://localhost:5173>. The lab opens already running with a rectangular barrier.

To serve the production build the way the container does, from the repository root:

```bash
docker compose up --build
```

Then open <http://localhost:8080>.

> [!NOTE]
> The Docker image has not been built or run yet: there was no Docker daemon where this project was developed. The nginx configuration and entrypoint script were verified by running nginx directly. Run `bash scripts/verify-docker.sh` to check the container on your machine.

## Usage

### Explore the lab

Pick a preset in the top bar (or press `1`–`4`), then change the setup in either of two ways: drag on the plot, or use the sliders under the stage. The tabs under the top bar switch the stage between **Lab**, **T(E)**, **T(a)**, **Packet** and **Converge**; the sliders, readout and validation panes stay in place and drive every view.

| Key | Action |
|---|---|
| `1` `2` `3` `4` | Rectangular, double, field-tilted, custom layers |
| `E` `H` `W` | Focus the energy, height or width slider |
| Arrow keys (`Shift` for ×10) | Nudge the focused slider or handle |
| `V` / `M` | Toggle the validation pane / the method drawer |
| `R` | Reset the current preset |
| `Ctrl`/`⌘` + `K` | Command palette |
| `?` | Help |

### Share a setup

The address bar always reflects the current setup, so copying the URL (or pressing **link**) reopens exactly what you see. Values are clamped to the slider limits when a URL is loaded.

| Parameter | Meaning |
|---|---|
| `p` | Preset: `rect`, `double`, `tilted`, `custom` |
| `E`, `V`, `a` | Energy (eV), barrier height (eV), barrier width (nm) |
| `w`, `b` | Gap between the double barriers (nm), tilt bias (eV) |
| `m` | Mass in electron masses |
| `L` | Custom layers as `width:height` pairs, for example `0.4:1,0.4:0,0.4:1.5` |
| `v` | View: `lab`, `sweepE`, `sweepA`, `packet`, `converge` |

For example, an electron at 0.5 eV against a 1 eV, 0.6 nm barrier on the T(E) sweep: `/?p=rect&E=0.5&V=1&a=0.6&v=sweepE`.

### The sweep, packet and convergence views

<table>
<tr>
<td width="50%"><img src="docs/img/sweep.png" alt="T(E) sweep for a double barrier showing resonance peaks, with FDM and reference curves overlapping"></td>
<td width="50%"><img src="docs/img/packet.png" alt="A Gaussian wavepacket approaching a barrier, with reflected, inside and transmitted probabilities listed below the plot"></td>
</tr>
<tr>
<td align="center">T(E) for a double barrier</td>
<td align="center">Wavepacket (Crank–Nicolson)</td>
</tr>
</table>

### The Learn page

`/learn` (the **Learn** button in the top bar) is a guide to every idea in the app: the Born rule, the Schrödinger equation and units, scattering and flux, evanescent decay, resonances, the finite-difference method, boundary conditions, the Thomas algorithm, transfer matrices, validation and convergence, Crank–Nicolson wavepackets, and where tunneling shows up in practice. It has three interactive demos, "▶" links that open the lab already set up, and a filterable glossary.

<img src="docs/img/learn.png" alt="The Learn page with a contents list on the left and the section on tunneling versus classical physics on the right" width="640">

## Configuration

The app needs no configuration to run. These variables are read by `docker-compose.yml` and the container; see [`.env.example`](.env.example).

| Variable | Required | Default | Description |
|---|---|---|---|
| `FRONTEND_PORT` | no | `8080` | Host port the nginx container publishes |
| `VITE_DEV_PORT` | no | `5173` | Port of the native Vite dev server |
| `VITE_APP_VERSION` | no | `0.2.0` | Version string shown in the method drawer footer |
| `SITE_URL` | no | `http://localhost:8080` | Public origin, used only for the canonical tag (build argument) |
| `ALLOW_INDEXING` | no | `false` | Leave `false`: the app sends `noindex` everywhere unless this is `true` |
| `SEO_MODE` | no | `none` | Search-engine mode; `none` for this app |
| `CANONICAL_HOST` | no | empty | Unused while `SEO_MODE=none` |
| `NON_CANONICAL_HOST` | no | empty | Unused while `SEO_MODE=none` |

## Architecture

```mermaid
flowchart LR
  ui["features: UI, plots, controls"] --> store["state: Zustand store and URL sync"]
  store --> engine["engine: memoised pipeline"]
  engine --> domain["domain: pure physics"]
  domain --> fdm["FDM and Thomas solver"]
  domain --> refs["analytic and transfer-matrix references"]
  domain --> packet["Crank-Nicolson wavepacket"]
```

The code is layered one way: `features/*` (React views) read the `state/` store, which asks `engine/pipeline.ts` for results, which calls only the pure functions in `domain/`. `domain/` has no React, DOM, timers or randomness (a lint rule and a script enforce this), so the whole solver can move into a Web Worker later without touching the UI. Nothing is sent over the network after the page loads. The decisions and rejected alternatives are in [`docs/pipeline/04-architecture.md`](docs/pipeline/04-architecture.md).

## How it is checked

Units are electron-volts, nanometres and electron masses (ħ²/2mₑ = 0.0380998 eV·nm²). The boundary rows use the grid's discrete wavenumber, which makes T + R = 1 hold to rounding by construction; accuracy is therefore judged against the independent references, not by the flux check alone.

| Check | Result |
|---|---|
| FDM vs closed form, rectangular barrier (800 cases) | worst relative error 0.048 % |
| FDM vs transfer matrix, double barrier (800 cases) | worst 0.45 % |
| FDM vs transfer matrix, field-tilted barrier (800 cases) | worst 0.046 % (reference is a 400-step staircase) |
| Flux \|T + R − 1\| | about 1.5e-14 |
| Convergence order | 1.91 fitted (second order expected) |
| Wavepacket, transmitted fraction vs stationary T | 0.7932 vs 0.7930 (narrow packet) |
| Thomas solve time | 0.04 / 0.15 / 0.42 ms at N = 1k / 4k / 16k |

The full test matrix, with what is and is not verified, is in [`docs/pipeline/07-verification.md`](docs/pipeline/07-verification.md).

## Project structure

```text
frontend/
  src/domain/        pure physics: FDM, Thomas, analytic, transfer matrix, packet, sweeps, share, CSV
  src/engine/        memoised pipeline between the UI and the domain
  src/state/         Zustand store, URL sync
  src/features/      lab, controls, readout, validation, method drawer, views, Learn page
  src/components/    UI primitives and the uPlot adapter
  vite/swPlugin.ts   emits the offline service worker
  e2e/               Playwright tests
  nginx.conf         container web server (real 404, noindex, CSP)
scripts/             pipeline gates, verification runner, Docker check
docs/pipeline/       problem, scope, domain, architecture and verification documents
docs/runbooks/       rollback runbook
reports/             verification reports and benchmark output
```

## Development

Run these from `frontend/`:

```bash
cd frontend
npm run typecheck
npm run lint
npm test
npm run bench
npm run eval
```

`npm test` runs the 43 unit tests with network access blocked. `npm run eval` prints the tolerance sweep above and `npm run bench` writes solver timings.

The browser tests need a Chromium for Playwright (`npx playwright install chromium`), then:

```bash
cd frontend
npm run e2e
```

To run every verification gate from the repository root:

```bash
node scripts/run-verification.mjs
node scripts/gate-07.mjs
```

 
## FAQ

<details>
<summary>Does it need internet?</summary>

Only for the first load. After that a service worker serves the cached app, so reloads work offline. Nothing is sent anywhere.

</details>

<details>
<summary>Why does the field-tilted barrier show a "staircase" reference?</summary>

A sloped potential has no exact flat-slab form, so the transfer-matrix reference approximates it with 400 thin flat steps. Its measured error against the solver is about 0.05 %.

</details>

<details>
<summary>Why do proton and alpha packets sometimes refuse to run?</summary>

A heavy particle has a very short wavelength, so the packet grid needs many points. The packet view stops at 6 000 grid points and says so; try a narrower barrier or a lighter particle. Electron, proton and alpha at default settings all run.

</details>

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first; it covers setup, tests and the pull request checklist. Release notes are in [CHANGELOG.md](CHANGELOG.md).

## Security

This is a static, client-only app with no accounts or user data. Please report anything you find privately, as described in [SECURITY.md](SECURITY.md).

## License

Released under the MIT license. See [LICENSE](LICENSE).

## Acknowledgements

Built with [React](https://react.dev), [Vite](https://vite.dev), [uPlot](https://github.com/leeoniya/uPlot), [KaTeX](https://katex.org), [Zustand](https://github.com/pmndrs/zustand), [Radix UI](https://www.radix-ui.com), [Tailwind CSS](https://tailwindcss.com) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/). Interaction ideas from [PhET](https://phet.colorado.edu).
