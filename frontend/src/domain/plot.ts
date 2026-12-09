import type { Grid, PlotSeries, Potential, Solution } from './types';

/**
 * Decimates the solution for drawing. Up to maxPoints nodes are copied as-is. Above that, each
 * bucket keeps the nodes holding the min and max of |ψ|² (plus barrier-edge nodes where V jumps),
 * in x order, so peaks and edges are never lost.
 */
export function toPlotSeries(sol: Solution, g: Grid, pot: Potential, maxPoints = 1500): PlotSeries {
  const n = g.n_points;
  let idx: number[];
  if (n <= maxPoints) {
    idx = Array.from({ length: n }, (_, j) => j);
  } else {
    const keep = new Set<number>([0, n - 1]);
    const buckets = Math.max(1, Math.floor(maxPoints / 2) - 1);
    const size = n / buckets;
    for (let bkt = 0; bkt < buckets; bkt++) {
      const lo = Math.floor(bkt * size);
      const hi = Math.min(n, Math.floor((bkt + 1) * size));
      let iMin = lo;
      let iMax = lo;
      for (let j = lo; j < hi; j++) {
        const v = sol.prob_density[j] ?? 0;
        if (v < (sol.prob_density[iMin] ?? 0)) iMin = j;
        if (v > (sol.prob_density[iMax] ?? 0)) iMax = j;
      }
      keep.add(iMin);
      keep.add(iMax);
    }
    const vScale = Math.max(1e-9, pot.v_max_ev - Math.min(pot.v_right_ev, 0));
    for (let j = 1; j < n; j++) {
      if (Math.abs((pot.v_ev[j] ?? 0) - (pot.v_ev[j - 1] ?? 0)) > 0.02 * vScale) {
        keep.add(j - 1);
        keep.add(j);
      }
    }
    idx = [...keep].sort((x, y) => x - y);
  }
  const m = idx.length;
  const x = new Float64Array(m);
  const re = new Float64Array(m);
  const im = new Float64Array(m);
  const pr = new Float64Array(m);
  const v = new Float64Array(m);
  idx.forEach((j, k) => {
    x[k] = g.x_min_nm + j * g.h_nm;
    re[k] = sol.psi_re[j] ?? 0;
    im[k] = sol.psi_im[j] ?? 0;
    pr[k] = sol.prob_density[j] ?? 0;
    v[k] = pot.v_ev[j] ?? 0;
  });
  return { key: `${sol.key}#${maxPoints}`, solution_key: sol.key, x, psi_re: re, psi_im: im, prob_density: pr, v, energy_line_ev: 0 };
}

/** Same as toPlotSeries but stamps the energy line. */
export function toPlotSeriesWithEnergy(sol: Solution, g: Grid, pot: Potential, energy_ev: number, maxPoints = 1500): PlotSeries {
  return { ...toPlotSeries(sol, g, pot, maxPoints), energy_line_ev: energy_ev };
}
