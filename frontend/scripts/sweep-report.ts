/** DIFF-001: sweep E, V0, a for every preset and write the worst errors to reports/sweep-tolerance.json. */
import { writeFileSync } from 'node:fs';
import { analyticRectT, compareError, makeParams, runFdm, transferMatrix, type PresetKey } from '../src/domain';

const lin = (lo: number, hi: number, n: number) => Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));
const rows: Record<string, unknown>[] = [];
for (const preset of ['rect', 'double', 'tilted'] as PresetKey[]) {
  let worstAn = 0,
    worstTmm = 0,
    worstFlux = 0,
    n = 0;
  let worstCase = '';
  for (const v0 of [0.1, 0.5, 1, 2, 3])
    for (const a of preset === 'double' ? [0.1, 0.3, 0.6, 1] : [0.1, 0.5, 1, 2])
      for (const e of lin(0.01, 4, 40)) {
        const p = makeParams(preset, { energy_ev: e, barrier_height_ev: v0, barrier_width_nm: a });
        const run = runFdm(p);
        const s = run.solution;
        const tm = transferMatrix(run.potential.segments, e, 0, run.potential.v_right_ev, 1);
        const et = compareError(s.transmission, tm.T);
        if (et > worstTmm) {
          worstTmm = et;
          worstCase = `V0=${v0} a=${a} E=${e.toFixed(3)}`;
        }
        if (preset === 'rect') worstAn = Math.max(worstAn, compareError(s.transmission, analyticRectT(e, v0, a, 1)));
        worstFlux = Math.max(worstFlux, s.flux_error);
        n++;
      }
  rows.push({
    preset,
    cases: n,
    worst_err_vs_analytic: preset === 'rect' ? worstAn : null,
    worst_err_vs_tmm: worstTmm,
    worst_case_tmm: worstCase,
    worst_flux_error: worstFlux,
  });
}
console.table(rows);
const LIMIT = { tmm: 0.01, analytic: 0.01, flux: 1e-3 };
const bad = rows.filter(
  (r) =>
    Number(r.worst_err_vs_tmm) > LIMIT.tmm ||
    Number(r.worst_err_vs_analytic ?? 0) > LIMIT.analytic ||
    Number(r.worst_flux_error) > LIMIT.flux,
);
writeFileSync(
  new URL('../../reports/sweep-tolerance.json', import.meta.url),
  JSON.stringify({ generated: new Date().toISOString(), tolerances: { rel: 0.01, abs: 1e-6, flux: 1e-3 }, rows }, null, 2),
);
if (bad.length) {
  console.error('FAIL: tolerance exceeded for', bad.map((r) => r.preset).join(', '));
  process.exit(1);
}
console.log('eval passed: all presets within 1% and |T+R-1| < 1e-3');
