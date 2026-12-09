/** DIFF-003: median Thomas solve and full-pipeline times for several grid sizes -> reports/bench.json. */
import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { assembleSystem, buildPotential, makeGrid, makeParams, thomasSolve } from '../src/domain';
import { createPipeline } from '../src/engine/pipeline';

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const rows: Record<string, unknown>[] = [];
for (const target of [1000, 4000, 16000]) {
  const p = makeParams('rect', { barrier_width_nm: 1 });
  const span = 3; // nm: 1 + 1 padding each side
  const g = makeGrid(p, { h_max: span / (target - 1), n_max: 50000 });
  const sys = assembleSystem(g, buildPotential(p, g), p);
  const ts: number[] = [];
  for (let i = 0; i < 200; i++) {
    const t0 = performance.now();
    thomasSolve(sys);
    ts.push(performance.now() - t0);
  }
  rows.push({ n_points: g.n_points, thomas_median_ms: +median(ts).toFixed(4) });
}
const pipe = createPipeline({ now: () => performance.now(), cacheSize: 1 });
const full: number[] = [];
for (let i = 0; i < 200; i++) {
  const r = pipe.run(makeParams('rect', { energy_ev: 0.1 + (i % 100) * 0.03 }));
  if (r.status === 'ok') full.push(r.total_ms);
}
const defN = makeGrid(makeParams('rect')).n_points;
rows.push({ n_points: defN, pipeline_median_ms_default_rect: +median(full).toFixed(4) });
console.table(rows);
writeFileSync(
  new URL('../../reports/bench.json', import.meta.url),
  JSON.stringify({ generated: new Date().toISOString(), node: process.version, rows }, null, 2),
);
