import { complexArray } from './complex';
import { GridTooLarge, InvalidParams } from './errors';
import { discreteWavenumber } from './fdm/wavenumber';
import { buildPotential, validateParams } from './potentials';
import { barrierExtent } from './presets';
import type { ComplexArray, Grid, SimulationParams } from './types';
import { HBAR2_OVER_2ME, waveNumber } from './units';

/** ħ in eV·fs and mₑ in eV·fs²/nm² (so ħ²/2mₑ = 0.03810 eV·nm²). */
export const HBAR_EV_FS = 0.6582119569;
export const ME_EV_FS2_NM2 = (HBAR_EV_FS * HBAR_EV_FS) / (2 * HBAR2_OVER_2ME);

export const PACKET_N_MAX = 6000;
export const SIGMA_K0_RANGE = { min: 3, max: 16, default: 8 } as const;

export interface PacketSetup {
  readonly grid: Grid;
  readonly n: number;
  readonly h_nm: number;
  readonly dt_fs: number;
  /** Simulated time at which the transmitted packet has cleared the barrier. */
  readonly t_total_fs: number;
  readonly sigma_nm: number;
  readonly x0_nm: number;
  readonly k0_nm: number;
  readonly extent_nm: number;
  readonly v_ev: Float64Array;
  /** Prefactored Crank–Nicolson matrix: 1/pivot and c' for the complex Thomas sweep. */
  readonly inv: ComplexArray;
  readonly cp: ComplexArray;
  readonly rhs_coef: { readonly r: number; readonly theta: Float64Array };
  /** Scratch space reused by every step (the only mutable part). */
  readonly scratch: { readonly d: ComplexArray; readonly w: ComplexArray };
}

export interface PacketProbabilities {
  readonly left: number;
  readonly barrier: number;
  readonly right: number;
  readonly total: number;
}

/**
 * Gaussian wavepacket setup for Crank–Nicolson time stepping.
 *
 *   iħ ∂ψ/∂t = −(C/m) ∂²ψ/∂x² + V ψ   (C = ħ²/2mₑ)
 *   (1 + iΔt H/2ħ) ψⁿ⁺¹ = (1 − iΔt H/2ħ) ψⁿ      (unitary, second order in Δt and h)
 *
 * σ = sigma_k0 / k₀, so the relative momentum spread is 1/(2 sigma_k0). The grid follows the packet:
 * x ∈ [−12σ, extent + 10σ], k_max·h ≈ 0.2, Δt = h / (2 v_g).
 */
export function makePacketSetup(p: SimulationParams, sigmaK0: number = SIGMA_K0_RANGE.default, nMax: number = PACKET_N_MAX): PacketSetup {
  validateParams(p);
  if (!(sigmaK0 >= SIGMA_K0_RANGE.min / 2 && sigmaK0 <= SIGMA_K0_RANGE.max * 2)) throw new InvalidParams('packet width out of range');
  const m = p.mass_ratio;
  const vRight = p.preset_key === 'tilted' ? -(p.bias_ev ?? 0) : 0;
  const k0 = waveNumber(p.energy_ev, m);
  const sigma = sigmaK0 / k0;
  const sigmaK = 1 / (2 * sigma);
  const extent = barrierExtent(p);
  const xMin = -12 * sigma;
  const xMax = extent + 10 * sigma;
  const kMaxE = waveNumber(Math.max(p.energy_ev, Math.abs(p.energy_ev - vRight), p.barrier_height_ev), m);
  const kMax = kMaxE + 4 * sigmaK;
  // also resolve the thinnest feature: at least ~6 cells across a layer
  const minFeature = p.preset_key === 'custom' ? Math.min(...p.layers.map((l) => l.w)) : extent;
  const hTarget = Math.min(0.2 / kMax, minFeature / 6);
  const n = Math.ceil((xMax - xMin) / hTarget) + 1;
  if (n > nMax) throw new GridTooLarge(`packet needs ${n} grid points (limit ${nMax}); try a lighter particle or a narrower barrier`);
  const h = (xMax - xMin) / (n - 1);
  const grid: Grid = {
    key: `${p.key}|packet`,
    params_key: p.key,
    x_min_nm: xMin,
    x_max_nm: xMax,
    n_points: n,
    h_nm: h,
    points_per_wavelength: (2 * Math.PI) / (kMax * h),
    k_max: kMax,
  };
  const pot = buildPotential(p, grid);
  // group velocity ħk/m with the discrete dispersion at the packet's centre
  const q0 = discreteWavenumber(p.energy_ev, 0, h, m).q;
  const vL = (HBAR_EV_FS * q0) / (m * ME_EV_FS2_NM2);
  const kR = p.energy_ev > vRight ? waveNumber(p.energy_ev - vRight, m) : 0;
  const vR = kR > 0 ? (HBAR_EV_FS * kR) / (m * ME_EV_FS2_NM2) : vL;
  const dt = h / (2 * vL);
  const tTotal = (6 * sigma + extent) / vL + (6 * sigma) / vR;

  const alpha = HBAR2_OVER_2ME / m;
  const r = (alpha * dt) / (2 * HBAR_EV_FS * h * h);
  const theta = new Float64Array(n);
  const inv = complexArray(n);
  const cp = complexArray(n);
  // LHS row j: a = c = −i r, b_j = 1 + i(2r + θ_j)
  let pRe = 0;
  let pIm = 0;
  for (let j = 0; j < n; j++) {
    theta[j] = ((pot.v_ev[j] ?? 0) * dt) / (2 * HBAR_EV_FS);
    let mRe = 1;
    let mIm = 2 * r + (theta[j] ?? 0);
    if (j > 0) {
      // m = b − a c'_{j−1},  a = (0, −r)
      mRe -= 0 * pRe - -r * pIm;
      mIm -= 0 * pIm + -r * pRe;
    }
    const mag2 = mRe * mRe + mIm * mIm;
    const iRe = mRe / mag2;
    const iIm = -mIm / mag2;
    inv.re[j] = iRe;
    inv.im[j] = iIm;
    // c' = c / m,  c = (0, −r)
    pRe = 0 * iRe - -r * iIm;
    pIm = 0 * iIm + -r * iRe;
    cp.re[j] = pRe;
    cp.im[j] = pIm;
  }
  return {
    grid,
    n,
    h_nm: h,
    dt_fs: dt,
    t_total_fs: tTotal,
    sigma_nm: sigma,
    x0_nm: -6 * sigma,
    k0_nm: q0,
    extent_nm: extent,
    v_ev: pot.v_ev,
    inv,
    cp,
    rhs_coef: { r, theta },
    scratch: { d: complexArray(n), w: complexArray(n) },
  };
}

/** ψ(x, 0): Gaussian of standard deviation σ in |ψ|², centred at −6σ, carrying wavenumber k₀. */
export function initialPacket(s: PacketSetup): ComplexArray {
  const psi = complexArray(s.n);
  const norm = Math.pow(2 * Math.PI * s.sigma_nm * s.sigma_nm, -0.25);
  for (let j = 0; j < s.n; j++) {
    const x = s.grid.x_min_nm + j * s.h_nm;
    const env = norm * Math.exp(-((x - s.x0_nm) ** 2) / (4 * s.sigma_nm * s.sigma_nm));
    psi.re[j] = env * Math.cos(s.k0_nm * x);
    psi.im[j] = env * Math.sin(s.k0_nm * x);
  }
  return psi;
}

/** Advances ψ in place by `steps` Crank–Nicolson steps (Dirichlet walls just outside the grid). */
export function stepPacket(s: PacketSetup, psi: ComplexArray, steps = 1): void {
  const n = s.n;
  const { r, theta } = s.rhs_coef;
  const { d } = s.scratch;
  for (let it = 0; it < steps; it++) {
    let dpRe = 0;
    let dpIm = 0;
    for (let j = 0; j < n; j++) {
      const cr = psi.re[j] ?? 0;
      const ci = psi.im[j] ?? 0;
      const lr = j > 0 ? (psi.re[j - 1] ?? 0) : 0;
      const li = j > 0 ? (psi.im[j - 1] ?? 0) : 0;
      const rr = j < n - 1 ? (psi.re[j + 1] ?? 0) : 0;
      const ri = j < n - 1 ? (psi.im[j + 1] ?? 0) : 0;
      const g = 2 * r + (theta[j] ?? 0);
      // rhs = (1 − i g) ψ_j + i r (ψ_{j−1} + ψ_{j+1})
      let bRe = cr + g * ci - r * (li + ri);
      let bIm = ci - g * cr + r * (lr + rr);
      // forward sweep: d'_j = (rhs_j − a d'_{j−1}) / m_j,  a = −i r
      if (j > 0) {
        bRe -= r * dpIm; // −(−i r)(dpRe + i dpIm) = i r dpRe − r dpIm
        bIm += r * dpRe;
      }
      const iRe = s.inv.re[j] ?? 0;
      const iIm = s.inv.im[j] ?? 0;
      dpRe = bRe * iRe - bIm * iIm;
      dpIm = bRe * iIm + bIm * iRe;
      d.re[j] = dpRe;
      d.im[j] = dpIm;
    }
    psi.re[n - 1] = d.re[n - 1] ?? 0;
    psi.im[n - 1] = d.im[n - 1] ?? 0;
    for (let j = n - 2; j >= 0; j--) {
      const xr = psi.re[j + 1] ?? 0;
      const xi = psi.im[j + 1] ?? 0;
      const pr = s.cp.re[j] ?? 0;
      const pi = s.cp.im[j] ?? 0;
      psi.re[j] = (d.re[j] ?? 0) - (pr * xr - pi * xi);
      psi.im[j] = (d.im[j] ?? 0) - (pr * xi + pi * xr);
    }
  }
}

/** Probability left of the barrier, inside it, and right of it (rectangle rule), plus the total. */
export function packetProbabilities(s: PacketSetup, psi: ComplexArray): PacketProbabilities {
  let left = 0;
  let barrier = 0;
  let right = 0;
  for (let j = 0; j < s.n; j++) {
    const x = s.grid.x_min_nm + j * s.h_nm;
    const pr = (psi.re[j] ?? 0) ** 2 + (psi.im[j] ?? 0) ** 2;
    if (x < 0) left += pr;
    else if (x <= s.extent_nm) barrier += pr;
    else right += pr;
  }
  const f = s.h_nm;
  return { left: left * f, barrier: barrier * f, right: right * f, total: (left + barrier + right) * f };
}

/** |ψ|² on the grid, for plotting. */
export function packetDensity(s: PacketSetup, psi: ComplexArray, out: Float64Array = new Float64Array(s.n)): Float64Array {
  for (let j = 0; j < s.n; j++) out[j] = (psi.re[j] ?? 0) ** 2 + (psi.im[j] ?? 0) ** 2;
  return out;
}
