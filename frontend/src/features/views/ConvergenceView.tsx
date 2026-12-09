import { useDeferredValue, useEffect, useMemo } from 'react';
import type uPlot from 'uplot';
import { ScopePlot, type PlotData } from '../../components/adapters/ScopePlot';
import { EmptyState, ErrorState, Pane } from '../../components/ui/primitives';
import { convergenceStudy, toCsv, type ConvergenceStudy } from '../../domain';
import { useParams } from '../../state/useLabResult';
import { setCsvProvider } from '../export/registry';
import { axisStyle, tokens } from '../lab/plotTheme';

type Outcome = { ok: ConvergenceStudy } | { err: string };

/** Error of the FDM transmission against the reference as h shrinks (log–log); slope ≈ 2 is the expected order. */
export function ConvergenceView() {
  const params = useParams();
  const deferred = useDeferredValue(params);
  const result: Outcome = useMemo(() => {
    try {
      return { ok: convergenceStudy(deferred) };
    } catch (e) {
      return { err: e instanceof Error ? e.message : String(e) };
    }
  }, [deferred]);
  const study = 'ok' in result ? result.ok : null;

  const data: PlotData | null = useMemo(() => {
    if (!study || study.points.length < 2) return null;
    const pts = [...study.points].filter((p) => p.err > 0).sort((a, b) => a.h_nm - b.h_nm);
    if (pts.length < 2) return null;
    const last = pts[pts.length - 1];
    const anchor = last ?? pts[0];
    const x = pts.map((p) => p.h_nm);
    const y = pts.map((p) => p.err);
    // slope-2 guide through the coarsest point
    const guide = x.map((h) => (anchor ? anchor.err * (h / anchor.h_nm) ** 2 : null));
    return [x, y, guide];
  }, [study]);

  useEffect(() => {
    if (!study) {
      setCsvProvider(null);
      return;
    }
    setCsvProvider({
      filename: 'qts-convergence.csv',
      build: () =>
        toCsv([
          { name: 'kh_target', values: study.points.map((p) => p.kh) },
          { name: 'h_nm', values: study.points.map((p) => p.h_nm) },
          { name: 'N', values: study.points.map((p) => p.n_points) },
          { name: 'T_fdm', values: study.points.map((p) => p.t_fdm) },
          { name: 'error', values: study.points.map((p) => p.err) },
        ]),
    });
    return () => setCsvProvider(null);
  }, [study]);

  const options = useMemo(() => {
    const t = tokens();
    const o: Omit<uPlot.Options, 'width' | 'height'> = {
      cursor: { show: false },
      legend: { show: false },
      padding: [10, 14, 0, 0],
      scales: { x: { time: false, distr: 3, log: 10 }, y: { distr: 3, log: 10 } },
      axes: [
        { ...axisStyle(t), size: 34, label: 'grid step h (nm)', labelSize: 14 },
        { ...axisStyle(t), size: 56, label: 'error in T', labelSize: 14 },
      ],
      series: [
        {},
        { label: 'error', stroke: t.psiRe, width: 2, points: { show: true, size: 7, fill: t.psiRe } },
        { label: 'slope 2', stroke: t.energy, width: 1.25, dash: [6, 4], points: { show: false } },
      ],
    };
    return o;
  }, []);

  return (
    <Pane
      title="stage · grid convergence"
      id="stage"
      className="qt-scope"
      bodyClassName="flex flex-col overflow-hidden"
      actions={
        <span className="hidden items-center gap-2 text-[10px] text-muted sm:flex">
          <span className="text-psi-re">● FDM error</span>
          <span className="text-energy">╌╌ slope 2</span>
        </span>
      }
    >
      {!study || !data ? (
        <EmptyState>{'err' in result ? <ErrorState code="CONVERGE" message={result.err} /> : 'refining…'}</EmptyState>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-[160px] flex-[3]">
            <ScopePlot options={options} optionsKey="converge" data={data} label="FDM error versus grid step on log-log axes" />
          </div>
          <div className="min-h-0 flex-[2] overflow-auto border-t border-line">
            <p className="m-0 px-2 py-1 text-[11px] text-muted" role="status">
              fitted order <span className="text-psi-re">{study.order === null ? '—' : study.order.toFixed(2)}</span> · reference T ={' '}
              {study.t_ref < 1e-3 ? study.t_ref.toExponential(3) : study.t_ref.toFixed(5)}
              {params.preset_key === 'tilted' ? ' · staircase reference limits the finest points' : ''}
            </p>
            <table className="w-full border-collapse text-[11px]">
              <caption className="sr-only">Grid refinement results</caption>
              <thead>
                <tr className="text-left text-dim">
                  <th className="px-2 py-0.5 font-normal">k·h</th>
                  <th className="px-2 py-0.5 font-normal">N</th>
                  <th className="px-2 py-0.5 font-normal">h (nm)</th>
                  <th className="px-2 py-0.5 font-normal">T (FDM)</th>
                  <th className="px-2 py-0.5 font-normal">error</th>
                </tr>
              </thead>
              <tbody>
                {study.points.map((p) => (
                  <tr key={p.kh} className="border-t border-line text-muted">
                    <td className="px-2 py-0.5">{p.kh}</td>
                    <td className="px-2 py-0.5">{p.n_points}</td>
                    <td className="px-2 py-0.5">{p.h_nm.toFixed(5)}</td>
                    <td className="px-2 py-0.5">{p.t_fdm.toPrecision(6)}</td>
                    <td className="px-2 py-0.5 text-fg">{p.err.toExponential(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Pane>
  );
}
