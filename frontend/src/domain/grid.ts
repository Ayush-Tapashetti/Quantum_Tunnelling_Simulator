import { GridTooLarge } from './errors';
import { barrierProfile, rightLeadPotential, validateParams } from './potentials';
import { barrierExtent } from './presets';
import type { Grid, SimulationParams } from './types';
import { waveNumber } from './units';

export interface GridOptions {
  /** Largest allowed step, nm. */
  readonly h_max?: number;
  /** Target k_max·h (phase error per step). */
  readonly kh_max?: number;
  readonly n_max?: number;
}

export const GRID_DEFAULTS = { h_max: 0.005, kh_max: 0.1, n_max: 20000 } as const;

/**
 * Uniform grid over [−padding, extent + padding].
 * h = min(h_max, kh_max / k_max), where k_max is the largest local wavenumber (or decay
 * constant) anywhere on the domain, so k·h ≤ 0.1 everywhere and the FDM phase error stays ≲ 0.1 %.
 */
export function makeGrid(p: SimulationParams, opts: GridOptions = {}): Grid {
  validateParams(p);
  const { h_max, kh_max, n_max } = { ...GRID_DEFAULTS, ...opts };
  const vs = [0, rightLeadPotential(p), ...barrierProfile(p).flatMap((s) => [s.v0, s.v1])];
  const maxKe = Math.max(...vs.map((v) => Math.abs(p.energy_ev - v)));
  const kMax = waveNumber(maxKe, p.mass_ratio);
  const hTarget = Math.min(h_max, kh_max / Math.max(kMax, 1e-12));
  const xMin = -p.lead_padding_nm;
  const xMax = barrierExtent(p) + p.lead_padding_nm;
  const n = Math.ceil((xMax - xMin) / hTarget) + 1;
  if (n > n_max) {
    throw new GridTooLarge(`needs ${n} grid points (limit ${n_max}); reduce the width or the energy range`);
  }
  const h = (xMax - xMin) / (n - 1);
  return {
    key: p.key,
    params_key: p.key,
    x_min_nm: xMin,
    x_max_nm: xMax,
    n_points: n,
    h_nm: h,
    points_per_wavelength: (2 * Math.PI) / (Math.max(kMax, 1e-12) * h),
    k_max: kMax,
  };
}

export const gridX = (g: Grid, j: number): number => g.x_min_nm + j * g.h_nm;
