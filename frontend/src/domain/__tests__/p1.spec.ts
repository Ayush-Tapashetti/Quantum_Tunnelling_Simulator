import { describe, expect, it } from 'vitest';
import {
  analyticRectT,
  convergenceStudy,
  DEFAULT_LAYERS,
  decodeShareState,
  encodeShareState,
  initialPacket,
  makePacketSetup,
  makeParams,
  packetProbabilities,
  paramsFromShare,
  runFdm,
  stepPacket,
  sweepStudy,
  toCsv,
  transferMatrix,
  staircaseSegments,
  GridTooLarge,
  PARTICLES,
} from '../index';

describe('custom layers', () => {
  it('derives width and height from the layers', () => {
    const p = makeParams('custom', {
      layers: [
        { w: 0.3, v: 0.5 },
        { w: 0.2, v: 1.4 },
      ],
    });
    expect(p.barrier_width_nm).toBeCloseTo(0.5, 12);
    expect(p.barrier_height_ev).toBe(1.4);
  });
  it('a single slab equals the closed-form rectangle', () => {
    const c = makeParams('custom', { energy_ev: 0.5, layers: [{ w: 0.6, v: 1 }] });
    const t = runFdm(c).solution.transmission;
    expect(Math.abs(t - analyticRectT(0.5, 1, 0.6, 1)) / t).toBeLessThan(0.005);
  });
  it('three layers agree with the transfer matrix and conserve flux', () => {
    const c = makeParams('custom', { energy_ev: 0.7, layers: DEFAULT_LAYERS });
    const run = runFdm(c);
    const tmm = transferMatrix(staircaseSegments(c), 0.7, 0, 0, 1);
    expect(Math.abs(run.solution.transmission - tmm.T) / tmm.T).toBeLessThan(0.01);
    expect(run.solution.flux_error).toBeLessThan(1e-9);
  });
  it('layers are part of the cache key', () => {
    const a = makeParams('custom', { layers: [{ w: 0.3, v: 1 }] });
    const b = makeParams('custom', { layers: [{ w: 0.3, v: 1.1 }] });
    expect(a.key).not.toBe(b.key);
  });
});

describe('particles', () => {
  it('heavier particles tunnel less', () => {
    const t = (m: number) => runFdm(makeParams('rect', { energy_ev: 0.5, mass_ratio: m, barrier_width_nm: 0.3 })).solution.transmission;
    expect(t(1)).toBeGreaterThan(t(10));
    expect(t(10)).toBeGreaterThan(t(100));
  });
  it('lists electron, proton and alpha', () => {
    expect(PARTICLES.map((q) => q.key)).toEqual(['electron', 'proton', 'alpha']);
  });
});

describe('sweeps', () => {
  it('T(E) follows the analytic curve within 1 %', () => {
    const p = makeParams('rect', { barrier_width_nm: 0.5 });
    const s = sweepStudy(p, 'energy_ev', [0.1, 2], 40);
    s.fdm.forEach((t, i) => {
      const r = s.ref[i] ?? 0;
      expect(t).not.toBeNull();
      expect(Math.abs((t ?? 0) - r) / r).toBeLessThan(0.01);
    });
  });
  it('T(a) falls off roughly exponentially for E < V0', () => {
    const s = sweepStudy(makeParams('rect', { energy_ev: 0.3 }), 'barrier_width_nm', [0.2, 1.2], 20);
    for (let i = 1; i < s.ref.length; i++) expect(s.ref[i]).toBeLessThan(s.ref[i - 1] ?? 0);
  });
  it('width sweep on custom layers scales every layer', () => {
    const s = sweepStudy(makeParams('custom'), 'barrier_width_nm', [0.3, 1.5], 8);
    expect(s.fdm.every((t) => t !== null)).toBe(true);
  });
  it('marks points that need too fine a grid as null instead of throwing', () => {
    const p = makeParams('rect', { mass_ratio: 10000, barrier_width_nm: 2 });
    const s = sweepStudy(p, 'energy_ev', [0.5, 4], 4);
    expect(s.fdm.some((t) => t === null)).toBe(true);
  });
});

describe('convergence', () => {
  it('error shrinks with h and the fitted order is ≈ 2', () => {
    const c = convergenceStudy(makeParams('rect', { energy_ev: 0.5, barrier_width_nm: 0.6 }));
    expect(c.points.length).toBeGreaterThanOrEqual(5);
    const first = c.points[0]?.err ?? 0;
    const last = c.points[c.points.length - 1]?.err ?? 1;
    expect(last).toBeLessThan(first);
    expect(c.order).not.toBeNull();
    expect(c.order ?? 0).toBeGreaterThan(1.6);
    expect(c.order ?? 0).toBeLessThan(2.4);
  });
});

describe('wavepacket (Crank–Nicolson)', () => {
  const p = makeParams('rect', { energy_ev: 1.5, barrier_height_ev: 1, barrier_width_nm: 0.3 });
  it('conserves the norm while it moves', () => {
    const s = makePacketSetup(p, 16);
    const psi = initialPacket(s);
    expect(packetProbabilities(s, psi).total).toBeCloseTo(1, 3);
    stepPacket(s, psi, Math.ceil(s.t_total_fs / s.dt_fs));
    expect(packetProbabilities(s, psi).total).toBeCloseTo(1, 6);
  });
  it('transmitted probability matches the stationary T(E) for a narrow packet', () => {
    const s = makePacketSetup(p, 16);
    const psi = initialPacket(s);
    stepPacket(s, psi, Math.ceil(s.t_total_fs / s.dt_fs));
    const pr = packetProbabilities(s, psi);
    const t = runFdm(p).solution.transmission;
    expect(Math.abs(pr.right - t)).toBeLessThan(0.03);
    expect(Math.abs(pr.left - (1 - t))).toBeLessThan(0.03);
  });
  it('a tunnelling packet leaks only a little through', () => {
    const q = makeParams('rect', { energy_ev: 0.5, barrier_width_nm: 0.6 });
    const s = makePacketSetup(q, 10);
    const psi = initialPacket(s);
    stepPacket(s, psi, Math.ceil(s.t_total_fs / s.dt_fs));
    const pr = packetProbabilities(s, psi);
    expect(pr.right).toBeGreaterThan(0);
    expect(pr.right).toBeLessThan(0.2);
    expect(pr.left).toBeGreaterThan(0.8);
  });
  it('rejects setups that need too many grid points', () => {
    const heavy = makeParams('rect', { energy_ev: 4, barrier_width_nm: 2, mass_ratio: 10000 });
    expect(() => makePacketSetup(heavy, 8)).toThrow(GridTooLarge);
  });
});

describe('share state', () => {
  it('round-trips', () => {
    const p = makeParams('custom', {
      energy_ev: 0.8,
      mass_ratio: 4,
      layers: [
        { w: 0.2, v: 1.2 },
        { w: 0.5, v: 0.4 },
      ],
    });
    const state = { view: 'sweepE' as const, preset: 'custom' as const, values: { energy_ev: 0.8 }, mass: 4, layers: p.layers };
    const back = decodeShareState(encodeShareState(state));
    expect(back.view).toBe('sweepE');
    expect(back.preset).toBe('custom');
    expect(back.mass).toBe(4);
    expect(back.layers).toEqual(p.layers);
    expect(paramsFromShare(back).key).toBe(p.key);
  });
  it('clamps hostile values and ignores junk', () => {
    const s = decodeShareState('?p=rect&E=-5&V=1e9&a=abc&m=0&v=nope&L=9:9');
    expect(s.values.energy_ev).toBe(0.01);
    expect(s.values.barrier_height_ev).toBe(3);
    expect(s.values.barrier_width_nm).toBe(0.6);
    expect(s.mass).toBe(0.05);
    expect(s.view).toBe('lab');
    expect(s.preset).toBe('rect');
  });
  it('caps the number of layers and falls back on an empty list', () => {
    const many = Array.from({ length: 20 }, () => '0.1:1').join(',');
    expect(decodeShareState(`p=custom&L=${many}`).layers.length).toBe(6);
    expect(decodeShareState('p=custom&L=x:y').layers).toEqual(DEFAULT_LAYERS);
  });
  it('unknown preset becomes rect', () => {
    expect(decodeShareState('p=zzz').preset).toBe('rect');
  });
});

describe('csv', () => {
  it('writes header, rows, blanks for null and pads short columns', () => {
    const csv = toCsv([
      { name: 'x', values: [1, 2, 3] },
      { name: 'y', values: [0.5, null] },
    ]);
    expect(csv).toBe('x,y\n1,0.5\n2,\n3,\n');
  });
});
