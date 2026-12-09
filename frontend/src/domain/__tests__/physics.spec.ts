import { describe, expect, it } from 'vitest';
import {
  analyticRectT,
  buildPotential,
  classicalPredict,
  compareValidation,
  GridTooLarge,
  InvalidParams,
  makeGrid,
  makeParams,
  runFdm,
  solveFdm,
  sweepTransmission,
  thomasSolve,
  toPlotSeries,
  TOLERANCES,
  transferMatrix,
  type SimulationParams,
  type TriSystem,
} from '..';
import { compareError } from '../validation';

/** Seeded LCG, so property tests are reproducible. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const linspace = (lo: number, hi: number, n: number): number[] => Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));

function withinTol(value: number, ref: number): boolean {
  const err = compareError(value, ref);
  return Math.abs(ref) >= 1e-4 ? err <= TOLERANCES.rel : err <= TOLERANCES.abs;
}

describe('thomasSolve', () => {
  it('matches a dense Gaussian solve on random complex tridiagonal systems', () => {
    const r = rng(7);
    for (let trial = 0; trial < 20; trial++) {
      const n = 3 + Math.floor(r() * 30);
      const mk = () => ({
        re: Float64Array.from({ length: n }, () => r() * 2 - 1),
        im: Float64Array.from({ length: n }, () => r() * 2 - 1),
      });
      const a = mk();
      const c = mk();
      const b = mk();
      for (let j = 0; j < n; j++) b.re[j] = (b.re[j] ?? 0) + 4; // diagonally dominant
      const rhs = mk();
      const sys: TriSystem = { a, b, c, rhs, q_left: 0, q_right: { q: 0, propagating: true } };
      const { psi } = thomasSolve(sys);
      // residual check
      for (let j = 0; j < n; j++) {
        let re = (b.re[j] ?? 0) * (psi.re[j] ?? 0) - (b.im[j] ?? 0) * (psi.im[j] ?? 0);
        let im = (b.re[j] ?? 0) * (psi.im[j] ?? 0) + (b.im[j] ?? 0) * (psi.re[j] ?? 0);
        if (j > 0) {
          re += (a.re[j] ?? 0) * (psi.re[j - 1] ?? 0) - (a.im[j] ?? 0) * (psi.im[j - 1] ?? 0);
          im += (a.re[j] ?? 0) * (psi.im[j - 1] ?? 0) + (a.im[j] ?? 0) * (psi.re[j - 1] ?? 0);
        }
        if (j < n - 1) {
          re += (c.re[j] ?? 0) * (psi.re[j + 1] ?? 0) - (c.im[j] ?? 0) * (psi.im[j + 1] ?? 0);
          im += (c.re[j] ?? 0) * (psi.im[j + 1] ?? 0) + (c.im[j] ?? 0) * (psi.re[j + 1] ?? 0);
        }
        expect(Math.abs(re - (rhs.re[j] ?? 0))).toBeLessThan(1e-10);
        expect(Math.abs(im - (rhs.im[j] ?? 0))).toBeLessThan(1e-10);
      }
    }
  });

  it('keeps every pivot strictly in the upper half-plane for the scattering system', () => {
    const run = runFdm(makeParams('rect', { energy_ev: 0.2, barrier_height_ev: 3, barrier_width_nm: 2 }));
    expect(run.solution.min_pivot_abs).toBeGreaterThan(1e-6);
  });
});

describe('analytic vs transfer matrix (two independent references)', () => {
  it('agree to 1e-9 for a rectangular barrier across E < V₀, E = V₀ and E > V₀', () => {
    for (const v0 of [0.5, 1, 3]) {
      for (const a of [0.1, 0.6, 2]) {
        for (const e of [...linspace(0.01, 4, 60), v0]) {
          const an = analyticRectT(e, v0, a, 1);
          const tm = transferMatrix([{ x0: 0, x1: a, v0, v1: v0 }], e, 0, 0, 1);
          expect(compareError(tm.T, an)).toBeLessThan(1e-9);
          expect(Math.abs(tm.T + tm.R - 1)).toBeLessThan(1e-9);
        }
      }
    }
  });

  it('analytic T is finite and tiny (not NaN) for very thick barriers', () => {
    const t = analyticRectT(0.1, 3, 200, 1);
    expect(Number.isFinite(t)).toBe(true);
    expect(t).toBeGreaterThanOrEqual(0);
    expect(t).toBeLessThan(1e-300);
  });

  it('transfer matrix survives a thick barrier without overflow', () => {
    const tm = transferMatrix([{ x0: 0, x1: 30, v0: 3, v1: 3 }], 0.1, 0, 0, 1);
    expect(Number.isFinite(tm.T)).toBe(true);
    expect(tm.T).toBeLessThan(1e-50);
  });
});

describe('FEAT-001 acceptance: FDM vs analytic, rectangular barrier', () => {
  it('V₀=1 eV, a=1 nm, E ∈ [0.05, 3] eV: T within 1 % (or 1e-6 abs) and |T+R−1| < 1e-3', () => {
    for (const e of linspace(0.05, 3, 120)) {
      const sol = solveFdm(makeParams('rect', { energy_ev: e, barrier_height_ev: 1, barrier_width_nm: 1 }));
      const an = analyticRectT(e, 1, 1, 1);
      expect(withinTol(sol.transmission, an), `E=${e} fdm=${sol.transmission} exact=${an}`).toBe(true);
      expect(sol.flux_error).toBeLessThan(1e-3);
    }
  });

  it('holds across the default slider ranges (V₀ 0.1–3 eV, a 0.1–2 nm, E 0.01–4 eV)', () => {
    let worst = 0;
    for (const v0 of [0.1, 0.5, 1.5, 3]) {
      for (const a of [0.1, 0.5, 1.2, 2]) {
        for (const e of linspace(0.01, 4, 25)) {
          const sol = solveFdm(makeParams('rect', { energy_ev: e, barrier_height_ev: v0, barrier_width_nm: a }));
          const an = analyticRectT(e, v0, a, 1);
          const ok = withinTol(sol.transmission, an);
          if (!ok) throw new InvalidParams(`out of tolerance: V0=${v0} a=${a} E=${e} fdm=${sol.transmission} exact=${an}`);
          worst = Math.max(worst, sol.flux_error);
        }
      }
    }
    expect(worst).toBeLessThan(1e-3);
  });
});

describe('FEAT-003: presets beyond the textbook', () => {
  it('double barrier FDM matches the exact transfer matrix', () => {
    for (const e of linspace(0.02, 2.5, 50)) {
      const p = makeParams('double', { energy_ev: e });
      const run = runFdm(p);
      const tm = transferMatrix(run.potential.segments, e, 0, 0, 1);
      expect(withinTol(run.solution.transmission, tm.T), `E=${e}`).toBe(true);
    }
  });

  it('double barrier has a resonance with T > 0.9 below the barrier top', () => {
    const p = makeParams('double', { barrier_height_ev: 1, barrier_width_nm: 0.3, well_width_nm: 1 });
    const { x, T } = sweepTransmission(p, 'energy_ev', [0.05, 0.95], 600);
    const best = Math.max(...T);
    const at = x[T.indexOf(best)] ?? 0;
    expect(best).toBeGreaterThan(0.9);
    expect(at).toBeLessThan(1);
  });

  it('field-tilted barrier FDM matches the staircase transfer matrix', () => {
    for (const e of linspace(0.05, 2, 30)) {
      const p = makeParams('tilted', { energy_ev: e });
      const run = runFdm(p);
      const tm = transferMatrix(run.potential.segments, e, 0, run.potential.v_right_ev, 1);
      expect(withinTol(run.solution.transmission, tm.T), `E=${e} fdm=${run.solution.transmission} tmm=${tm.T}`).toBe(true);
      expect(run.solution.flux_error).toBeLessThan(1e-3);
    }
  });

  it('cell-averaged potential conserves ∫V dx for each preset', () => {
    for (const key of ['rect', 'double', 'tilted'] as const) {
      const p = makeParams(key, { barrier_width_nm: 0.537 });
      const g = makeGrid(p);
      const pot = buildPotential(p, g);
      let num = 0;
      for (let j = 0; j < g.n_points; j++) num += (pot.v_ev[j] ?? 0) * g.h_nm;
      // exact integral over the grid span [x_min − h/2, x_max + h/2]
      let exact = 0;
      for (const s of pot.profile) exact += 0.5 * (s.v0 + s.v1) * (s.x1 - s.x0);
      const ext = pot.profile.at(-1)?.x1 ?? 0;
      exact += pot.v_right_ev * (g.x_max_nm + g.h_nm / 2 - ext);
      expect(Math.abs(num - exact)).toBeLessThan(1e-9);
    }
  });

  it('V(x) matches the preset parameters at sampled interior points', () => {
    const p = makeParams('tilted', { barrier_height_ev: 1.2, barrier_width_nm: 1, bias_ev: 0.8 });
    const g = makeGrid(p);
    const pot = buildPotential(p, g);
    const at = (x: number) => pot.v_ev[Math.round((x - g.x_min_nm) / g.h_nm)] ?? NaN;
    expect(at(-0.5)).toBeCloseTo(0, 9);
    expect(at(0.5)).toBeCloseTo(0.8, 2);
    expect(at(1.5)).toBeCloseTo(-0.8, 9);
  });
});

describe('FEAT-004: classical prediction', () => {
  it('blocks below the barrier top while the quantum T is non-zero', () => {
    const p = makeParams('rect', { energy_ev: 0.5, barrier_height_ev: 1 });
    const run = runFdm(p);
    const cl = classicalPredict(p, run.potential);
    expect(cl.regime).toBe('tunneling');
    expect(cl.transmission).toBe(0);
    expect(cl.reflection).toBe(1);
    expect(run.solution.transmission).toBeGreaterThan(0);
  });

  it('passes above the barrier while the quantum T is below 1 (over-barrier reflection)', () => {
    const p = makeParams('rect', { energy_ev: 1.3, barrier_height_ev: 1, barrier_width_nm: 0.6 });
    const run = runFdm(p);
    const cl = classicalPredict(p, run.potential);
    expect(cl.regime).toBe('over_barrier');
    expect(cl.transmission).toBe(1);
    expect(run.solution.transmission).toBeLessThan(1);
  });
});

describe('FEAT-005: validation status', () => {
  const base = solveFdm(makeParams('rect'));
  it('passes when FDM matches the references', () => {
    const v = compareValidation(base, { analytic_t: base.transmission, tmm: { T: base.transmission, R: base.reflection } }, TOLERANCES);
    expect(v.status).toBe('pass');
  });
  it('fails when an error exceeds 1 %', () => {
    const v = compareValidation(base, { tmm: { T: base.transmission * 1.05, R: 0 } }, TOLERANCES);
    expect(v.status).toBe('fail');
  });
  it('warns when more than half of a limit is used', () => {
    const v = compareValidation(base, { tmm: { T: base.transmission / 1.007, R: 0 } }, TOLERANCES);
    expect(v.status).toBe('warn');
  });
  it('fails on flux error ≥ 1e-3', () => {
    const v = compareValidation({ ...base, flux_error: 2e-3 }, { tmm: { T: base.transmission, R: base.reflection } }, TOLERANCES);
    expect(v.status).toBe('fail');
  });
});

describe('properties over random parameters (seeded)', () => {
  it('0 ≤ T, R ≤ 1 and T + R ≈ 1 for every preset', () => {
    const r = rng(42);
    for (let i = 0; i < 150; i++) {
      const key = (['rect', 'double', 'tilted'] as const)[i % 3] ?? 'rect';
      const p: SimulationParams = makeParams(key, {
        energy_ev: 0.01 + r() * 3.99,
        barrier_height_ev: 0.1 + r() * 2.9,
        barrier_width_nm: 0.1 + r() * 0.9,
        well_width_nm: 0.2 + r() * 2.8,
        bias_ev: r() * 3,
      });
      const s = solveFdm(p);
      expect(s.transmission).toBeGreaterThanOrEqual(0);
      expect(s.transmission).toBeLessThanOrEqual(1 + 1e-9);
      expect(s.reflection).toBeGreaterThanOrEqual(0);
      expect(s.flux_error).toBeLessThan(1e-3);
    }
  });
});

describe('grid and errors', () => {
  it('keeps k·h ≤ 0.1 and the outer nodes inside the leads', () => {
    const p = makeParams('rect', { energy_ev: 4, barrier_height_ev: 3, barrier_width_nm: 2 });
    const g = makeGrid(p);
    expect(g.k_max * g.h_nm).toBeLessThanOrEqual(0.1 + 1e-12);
    expect(g.x_min_nm + g.h_nm * 1.5).toBeLessThan(0);
  });
  it('throws GridTooLarge past n_max', () => {
    expect(() => makeGrid(makeParams('rect'), { n_max: 100 })).toThrow(GridTooLarge);
  });
  it('throws InvalidParams for non-physical input', () => {
    expect(() => solveFdm(makeParams('rect', { energy_ev: -1 }))).toThrow(InvalidParams);
    expect(() => solveFdm(makeParams('rect', { barrier_width_nm: 0 }))).toThrow(InvalidParams);
    expect(() => analyticRectT(0, 1, 1, 1)).toThrow(InvalidParams);
  });
});

describe('toPlotSeries', () => {
  it('never drops the global peak of |ψ|² when decimating', () => {
    const p = makeParams('double', { energy_ev: 0.37 });
    const run = runFdm(p);
    const s = toPlotSeries(run.solution, run.grid, run.potential, 300);
    expect(s.x.length).toBeLessThanOrEqual(run.grid.n_points);
    expect(Math.max(...s.prob_density)).toBe(Math.max(...run.solution.prob_density));
  });
});
