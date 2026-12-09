import { InvalidParams } from './errors';
import { barrierExtent, LAYER_V, LAYER_W, MAX_LAYERS } from './presets';
import type { Grid, Potential, Segment, SimulationParams } from './types';

const TMM_STAIRCASE_SLICES = 400;

const finitePos = (v: number | null): v is number => v !== null && Number.isFinite(v) && v > 0;

/** Throws InvalidParams unless the parameters describe a physical setup. */
export function validateParams(p: SimulationParams): void {
  if (!finitePos(p.energy_ev)) throw new InvalidParams('energy E must be > 0');
  if (!Number.isFinite(p.barrier_height_ev) || p.barrier_height_ev < 0) throw new InvalidParams('barrier height V₀ must be ≥ 0');
  if (!finitePos(p.barrier_width_nm)) throw new InvalidParams('barrier width a must be > 0');
  if (!finitePos(p.mass_ratio)) throw new InvalidParams('mass must be > 0');
  if (!finitePos(p.lead_padding_nm)) throw new InvalidParams('lead padding must be > 0');
  if (p.preset_key === 'double' && !finitePos(p.well_width_nm)) throw new InvalidParams('gap w must be > 0');
  if (p.preset_key === 'custom') {
    if (p.layers.length < 1 || p.layers.length > MAX_LAYERS) throw new InvalidParams(`custom needs 1–${MAX_LAYERS} layers`);
    for (const l of p.layers) {
      if (!Number.isFinite(l.w) || l.w < LAYER_W.min / 2 || l.w > LAYER_W.max * 2) throw new InvalidParams('layer width out of range');
      if (!Number.isFinite(l.v) || l.v < LAYER_V.min || l.v > LAYER_V.max * 2) throw new InvalidParams('layer height out of range');
    }
  }
  if (p.preset_key === 'tilted' && (p.bias_ev === null || !Number.isFinite(p.bias_ev) || p.bias_ev < 0))
    throw new InvalidParams('bias must be ≥ 0');
}

/** Exact V(x) profile over the barrier region [0, extent]. */
export function barrierProfile(p: SimulationParams): Segment[] {
  const { barrier_height_ev: v0, barrier_width_nm: a } = p;
  switch (p.preset_key) {
    case 'rect':
      return [{ x0: 0, x1: a, v0, v1: v0 }];
    case 'double': {
      const w = p.well_width_nm ?? 0;
      return [
        { x0: 0, x1: a, v0, v1: v0 },
        { x0: a, x1: a + w, v0: 0, v1: 0 },
        { x0: a + w, x1: 2 * a + w, v0, v1: v0 },
      ];
    }
    case 'tilted': {
      const bias = p.bias_ev ?? 0;
      return [{ x0: 0, x1: a, v0, v1: v0 - bias }];
    }
    case 'custom': {
      let x = 0;
      return p.layers.map((l) => {
        const s = { x0: x, x1: x + l.w, v0: l.v, v1: l.v };
        x += l.w;
        return s;
      });
    }
  }
}

export function rightLeadPotential(p: SimulationParams): number {
  return p.preset_key === 'tilted' ? -(p.bias_ev ?? 0) : 0;
}

/** Integral of V over [lo, hi], where V = 0 left of the barrier, follows `profile` inside it, and is vRight beyond. */
function integrateV(profile: readonly Segment[], extent: number, vRight: number, lo: number, hi: number): number {
  let sum = 0;
  for (const s of profile) {
    const a = Math.max(lo, s.x0);
    const b = Math.min(hi, s.x1);
    if (b <= a) continue;
    const slope = (s.v1 - s.v0) / (s.x1 - s.x0);
    const va = s.v0 + slope * (a - s.x0);
    const vb = s.v0 + slope * (b - s.x0);
    sum += 0.5 * (va + vb) * (b - a);
  }
  const r0 = Math.max(lo, extent);
  if (hi > r0) sum += vRight * (hi - r0);
  return sum;
}

/** Staircase (piecewise-constant) version of the profile, using midpoint values. */
function toStaircase(profile: readonly Segment[], slices: number): Segment[] {
  const out: Segment[] = [];
  for (const s of profile) {
    if (s.v0 === s.v1) {
      out.push(s);
      continue;
    }
    const dx = (s.x1 - s.x0) / slices;
    for (let i = 0; i < slices; i++) {
      const x0 = s.x0 + i * dx;
      const x1 = i === slices - 1 ? s.x1 : x0 + dx;
      const v = s.v0 + (s.v1 - s.v0) * ((i + 0.5) / slices);
      out.push({ x0, x1, v0: v, v1: v });
    }
  }
  return out;
}

/**
 * Builds V(x) on the grid. Each node holds the average of V over its cell [x - h/2, x + h/2],
 * so barrier edges that fall between nodes keep the right area (∫V dx), which keeps the
 * FDM error O(h²) instead of O(h) for arbitrary widths.
 */
export function buildPotential(p: SimulationParams, g: Grid): Potential {
  validateParams(p);
  const profile = barrierProfile(p);
  const extent = barrierExtent(p);
  const vRight = rightLeadPotential(p);
  const n = g.n_points;
  const h = g.h_nm;
  const v = new Float64Array(n);
  for (let j = 0; j < n; j++) {
    const x = g.x_min_nm + j * h;
    v[j] = integrateV(profile, extent, vRight, x - h / 2, x + h / 2) / h;
  }
  let vmax = Math.max(0, vRight);
  for (const s of profile) vmax = Math.max(vmax, s.v0, s.v1);
  return {
    key: p.key,
    params_key: p.key,
    v_ev: v,
    v_left_ev: 0,
    v_right_ev: vRight,
    v_max_ev: vmax,
    profile,
    segments: toStaircase(profile, TMM_STAIRCASE_SLICES),
  };
}

/** Piecewise-constant version of the barrier region used by the transfer-matrix reference. */
export function staircaseSegments(p: SimulationParams): Segment[] {
  return toStaircase(barrierProfile(p), TMM_STAIRCASE_SLICES);
}
