import { describe, expect, it } from 'vitest';
import { makeParams } from '../domain';
import { createPipeline } from './pipeline';

describe('engine pipeline', () => {
  it('returns every derived value for valid params', () => {
    const out = createPipeline().run(makeParams('rect'));
    expect(out.status).toBe('ok');
    if (out.status !== 'ok') return;
    expect(out.validation.status).toBe('pass');
    expect(out.validation.analytic_t).not.toBeNull();
    expect(out.series.x.length).toBeGreaterThan(10);
    expect(out.series.energy_line_ev).toBe(0.5);
  });

  it('turns domain errors into an error result instead of throwing', () => {
    const out = createPipeline().run(makeParams('rect', { energy_ev: -2 }));
    expect(out.status).toBe('error');
    if (out.status === 'error') expect(out.code).toBe('INVALID_PARAMS');
  });

  it('memoises by params key', () => {
    let calls = 0;
    const pipe = createPipeline({ now: () => ++calls });
    const p = makeParams('double');
    const a = pipe.run(p);
    const before = calls;
    const b = pipe.run(p);
    expect(b).toBe(a);
    expect(calls).toBe(before);
  });

  it('uses the staircase reference for the tilted preset and no analytic value', () => {
    const out = createPipeline().run(makeParams('tilted'));
    expect(out.status).toBe('ok');
    if (out.status !== 'ok') return;
    expect(out.validation.reference_kind).toBe('staircase');
    expect(out.validation.analytic_t).toBeNull();
  });
});
