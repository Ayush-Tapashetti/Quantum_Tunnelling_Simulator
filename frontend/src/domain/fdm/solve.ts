import { makeGrid, type GridOptions } from '../grid';
import { buildPotential } from '../potentials';
import type { Grid, Potential, SimulationParams, Solution, TriSystem } from '../types';
import { assembleSystem } from './assemble';
import { extractCoefficients } from './coefficients';
import { thomasSolve } from './thomas';

export interface FdmRun {
  readonly grid: Grid;
  readonly potential: Potential;
  readonly system: TriSystem;
  readonly solution: Solution;
}

/** Full pipeline, returning the intermediate objects too (the Method drawer shows them). */
export function runFdm(p: SimulationParams, now?: () => number, gridOpts?: GridOptions): FdmRun {
  const grid = makeGrid(p, gridOpts);
  const potential = buildPotential(p, grid);
  const system = assembleSystem(grid, potential, p);
  const t0 = now ? now() : 0;
  const { psi, min_pivot_abs } = thomasSolve(system);
  const t1 = now ? now() : 0;
  const { r, t, T, R } = extractCoefficients(psi, grid, system.q_left, system.q_right);
  const n = grid.n_points;
  const prob = new Float64Array(n);
  for (let j = 0; j < n; j++) {
    const re = psi.re[j] ?? 0;
    const im = psi.im[j] ?? 0;
    prob[j] = re * re + im * im;
  }
  const solution: Solution = {
    key: p.key,
    params_key: p.key,
    psi_re: psi.re,
    psi_im: psi.im,
    prob_density: prob,
    r_re: r.re,
    r_im: r.im,
    t_re: t.re,
    t_im: t.im,
    transmission: T,
    reflection: R,
    flux_error: Math.abs(T + R - 1),
    solve_ms: t1 - t0,
    min_pivot_abs,
  };
  return { grid, potential, system, solution };
}

/** FDM solve of the 1D scattering problem. Pure if `now` is omitted (solve_ms = 0). */
export function solveFdm(p: SimulationParams, now?: () => number): Solution {
  return runFdm(p, now).solution;
}
