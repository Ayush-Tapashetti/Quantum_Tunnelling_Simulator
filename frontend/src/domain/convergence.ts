import { GridTooLarge } from './errors';
import { runFdm } from './fdm/solve';
import { compareError } from './validation';
import { referenceT } from './sweep';
import type { SimulationParams } from './types';

export interface ConvergencePoint {
  /** Target k_max·h for this grid. */
  readonly kh: number;
  readonly h_nm: number;
  readonly n_points: number;
  readonly t_fdm: number;
  /** |T_fdm − T_ref| (relative when T_ref ≥ 1e-4, absolute below). */
  readonly err: number;
}

export interface ConvergenceStudy {
  readonly points: ConvergencePoint[];
  readonly t_ref: number;
  /** Least-squares slope of log(err) vs log(h) over the points above the rounding floor; ≈ 2 for this scheme. */
  readonly order: number | null;
}

export const DEFAULT_KH = [0.8, 0.5, 0.3, 0.2, 0.12, 0.08, 0.05, 0.03] as const;
const FLOOR = 1e-12;

/** Error of the FDM transmission against the reference as the grid is refined. */
export function convergenceStudy(p: SimulationParams, khList: readonly number[] = DEFAULT_KH): ConvergenceStudy {
  const tRef = referenceT(p);
  const points: ConvergencePoint[] = [];
  for (const kh of khList) {
    try {
      const run = runFdm(p, undefined, { kh_max: kh, h_max: 1e6 });
      const t = run.solution.transmission;
      points.push({ kh, h_nm: run.grid.h_nm, n_points: run.grid.n_points, t_fdm: t, err: compareError(t, tRef) });
    } catch (err) {
      if (!(err instanceof GridTooLarge)) throw err;
    }
  }
  return { points, t_ref: tRef, order: fitOrder(points) };
}

function fitOrder(points: readonly ConvergencePoint[]): number | null {
  const pts = points.filter((q) => q.err > FLOOR && q.h_nm > 0);
  if (pts.length < 3) return null;
  const xs = pts.map((q) => Math.log(q.h_nm));
  const ys = pts.map((q) => Math.log(q.err));
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < xs.length; i++) {
    sxy += ((xs[i] ?? 0) - mx) * ((ys[i] ?? 0) - my);
    sxx += ((xs[i] ?? 0) - mx) ** 2;
  }
  return sxx > 0 ? sxy / sxx : null;
}
