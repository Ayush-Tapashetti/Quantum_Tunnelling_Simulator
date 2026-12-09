import { GridTooLarge, InvalidParams } from './errors';
import { runFdm } from './fdm/solve';
import { barrierExtent, paramsWith, PRESETS } from './presets';
import { analyticRectT } from './reference/analytic';
import { transferMatrix } from './reference/tmm';
import { barrierProfile, rightLeadPotential, staircaseSegments } from './potentials';
import type { SimulationParams } from './types';

export type SweepField = 'energy_ev' | 'barrier_width_nm';

/** Copy of `p` with one swept field set to `v`. For the custom preset a width sweep scales every layer. */
function at(p: SimulationParams, field: SweepField, v: number): SimulationParams {
  if (field === 'barrier_width_nm' && p.preset_key === 'custom') {
    const total = p.layers.reduce((s, l) => s + l.w, 0);
    const f = v / total;
    return paramsWith(p, { layers: p.layers.map((l) => ({ w: l.w * f, v: l.v })) });
  }
  return paramsWith(p, { [field]: v });
}

/** Reference T (closed form for the rectangle, transfer matrix otherwise) at one sweep point. */
export function referenceT(q: SimulationParams): number {
  if (PRESETS[q.preset_key].has_analytic) return analyticRectT(q.energy_ev, q.barrier_height_ev, q.barrier_width_nm, q.mass_ratio);
  const vRight = rightLeadPotential(q);
  return transferMatrix(staircaseSegments(q), q.energy_ev, 0, vRight, q.mass_ratio).T;
}

export interface SweepStudy {
  readonly x: number[];
  /** FDM T at each x; null where the grid would be too large. */
  readonly fdm: (number | null)[];
  /** Independent reference T at each x. */
  readonly ref: number[];
}

/** Coarser grid than the live view (k·h ≤ 0.2): fast, and still within ≈0.5 % of the reference. */
const SWEEP_GRID = { kh_max: 0.2 } as const;

/**
 * T(E) or T(a) by repeated FDM solves, next to the reference curve.
 * Points whose grid would exceed the limit come back as null instead of aborting the sweep.
 */
export function sweepStudy(p: SimulationParams, field: SweepField, range: readonly [number, number], n: number): SweepStudy {
  const [lo, hi] = range;
  if (!(n >= 2) || !(hi > lo) || !(lo > 0)) throw new InvalidParams('sweep needs n ≥ 2 and 0 < lo < hi');
  const x: number[] = [];
  const fdm: (number | null)[] = [];
  const ref: number[] = [];
  for (let i = 0; i < n; i++) {
    const v = lo + ((hi - lo) * i) / (n - 1);
    const q = at(p, field, v);
    x.push(v);
    ref.push(referenceT(q));
    try {
      fdm.push(runFdm(q, undefined, SWEEP_GRID).solution.transmission);
    } catch (err) {
      if (err instanceof GridTooLarge) fdm.push(null);
      else throw err;
    }
  }
  return { x, fdm, ref };
}

/** T as a function of energy or width by repeated FDM solves (n ≥ 2 evenly spaced points). */
export function sweepTransmission(
  p: SimulationParams,
  field: SweepField,
  range: readonly [number, number],
  n: number,
): { x: number[]; T: number[] } {
  const [lo, hi] = range;
  if (!(n >= 2) || !(hi > lo)) throw new InvalidParams('sweep needs n ≥ 2 and hi > lo');
  const x: number[] = [];
  const T: number[] = [];
  for (let i = 0; i < n; i++) {
    const v = lo + ((hi - lo) * i) / (n - 1);
    x.push(v);
    T.push(runFdm(at(p, field, v)).solution.transmission);
  }
  return { x, T };
}

/** Sensible default sweep window for the current setup. */
export function defaultSweepRange(p: SimulationParams, field: SweepField): readonly [number, number] {
  if (field === 'energy_ev') {
    const vmax = Math.max(0.5, ...barrierProfile(p).flatMap((s) => [s.v0, s.v1]));
    return [0.02, Math.round(vmax * 2 * 10) / 10];
  }
  return [0.05, Math.max(1, Math.ceil(barrierExtent(p) * 2 * 10) / 10)];
}
