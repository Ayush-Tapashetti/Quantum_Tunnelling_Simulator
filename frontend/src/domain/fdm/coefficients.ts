import { abs2 } from '../complex';
import type { Complex, ComplexArray, Grid, WaveNumber } from '../types';

/**
 * r and t from the solved ψ.
 *   r = ψ_0 − 1                      (left node, incident amplitude 1)
 *   t = ψ_{N−1}                      (phase origin of the outgoing wave at the last node)
 *   R = |r|²,  T = (sin q_R h / sin q_L h) |t|²     (ratio of discrete group velocities)
 * T and R are read at opposite ends of the domain, so T + R ≈ 1 is a real consistency check.
 */
export function extractCoefficients(
  psi: ComplexArray,
  g: Grid,
  q_L: number,
  q_R: WaveNumber,
): { r: Complex; t: Complex; T: number; R: number } {
  const n = g.n_points;
  const h = g.h_nm;
  const r = { re: (psi.re[0] ?? 0) - 1, im: psi.im[0] ?? 0 };
  const t = { re: psi.re[n - 1] ?? 0, im: psi.im[n - 1] ?? 0 };
  const R = abs2(r.re, r.im);
  const T = q_R.propagating ? (Math.sin(q_R.q * h) / Math.sin(q_L * h)) * abs2(t.re, t.im) : 0;
  return { r, t, T, R };
}
