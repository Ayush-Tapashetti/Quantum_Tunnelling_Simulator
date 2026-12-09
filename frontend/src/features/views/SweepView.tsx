import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type uPlot from 'uplot';
import { ScopePlot, type PlotData } from '../../components/adapters/ScopePlot';
import { EmptyState, ErrorState, Pane, cn } from '../../components/ui/primitives';
import { defaultSweepRange, DomainError, sweepStudy, type SweepField, type SweepStudy } from '../../domain';
import { useLab } from '../../state/store';
import { useParams } from '../../state/useLabResult';
import { setCsvProvider } from '../export/registry';
import { axisStyle, drawVLine, tokens, withAlpha } from '../lab/plotTheme';
import { toCsv } from '../../domain';

const FLOOR = 1e-20;
const N_FULL = 160;
const N_DRAG = 48;

type Outcome = { ok: SweepStudy; range: readonly [number, number] } | { err: string };

export function SweepView({ field }: { field: SweepField }) {
  const params = useParams();
  const deferred = useDeferredValue(params);
  const dragging = useLab((s) => s.dragging);
  const setParam = useLab((s) => s.setParam);
  const setDragging = useLab((s) => s.setDragging);
  const [log, setLog] = useState(field === 'barrier_width_nm');
  const isEnergy = field === 'energy_ev';
  const clickable = isEnergy || params.preset_key !== 'custom';
  const current = isEnergy ? params.energy_ev : params.barrier_width_nm;
  const markerRef = useRef<number | null>(current);
  useLayoutEffect(() => {
    markerRef.current = current;
  });
  const [box, setBox] = useState<{ ox: number; oy: number; w: number; h: number } | null>(null);
  const rangeRef = useRef<readonly [number, number]>([0, 1]);

  const result: Outcome = useMemo(() => {
    try {
      const range = defaultSweepRange(deferred, field);
      return { ok: sweepStudy(deferred, field, range, dragging ? N_DRAG : N_FULL), range };
    } catch (e) {
      return { err: e instanceof DomainError || e instanceof Error ? e.message : String(e) };
    }
  }, [deferred, field, dragging]);

  const study = 'ok' in result ? result.ok : null;
  useLayoutEffect(() => {
    if ('ok' in result) rangeRef.current = result.range;
  }, [result]);

  const data: PlotData | null = useMemo(() => {
    if (!study) return null;
    const clip = (v: number | null): number | null => (v === null || !Number.isFinite(v) ? null : log && v < FLOOR ? null : v);
    const vmax = deferred.barrier_height_ev;
    const classical = study.x.map((x) => {
      const t = isEnergy ? (x > vmax ? 1 : 0) : deferred.energy_ev > vmax ? 1 : 0;
      return clip(t);
    });
    return [study.x, study.fdm.map(clip), study.ref.map(clip), classical];
  }, [study, log, isEnergy, deferred.barrier_height_ev, deferred.energy_ev]);

  useEffect(() => {
    if (!study) {
      setCsvProvider(null);
      return;
    }
    setCsvProvider({
      filename: isEnergy ? 'qts-T-vs-E.csv' : 'qts-T-vs-a.csv',
      build: () =>
        toCsv([
          { name: isEnergy ? 'E_eV' : 'a_nm', values: study.x },
          { name: 'T_fdm', values: study.fdm },
          { name: 'T_reference', values: study.ref },
        ]),
    });
    return () => setCsvProvider(null);
  }, [study, isEnergy]);

  const options = useMemo(() => {
    const t = tokens();
    const o: Omit<uPlot.Options, 'width' | 'height'> = {
      cursor: { show: false },
      legend: { show: false },
      padding: [10, 14, 0, 0],
      scales: {
        x: { time: false },
        y: log ? { distr: 3, log: 10, range: (_u, lo, hi) => [Math.max(FLOOR, lo), Math.min(1, hi) * 1.5] } : { range: () => [0, 1.05] },
      },
      axes: [
        { ...axisStyle(t), size: 34, label: isEnergy ? 'E (eV)' : 'barrier width a (nm)', labelSize: 14 },
        { ...axisStyle(t), size: 52, label: log ? 'T (log)' : 'T', labelSize: 14 },
      ],
      series: [
        {},
        { label: 'FDM', stroke: t.psiRe, width: 2, points: { show: false }, spanGaps: false },
        { label: 'reference', stroke: t.energy, width: 1.25, dash: [6, 4], points: { show: false } },
        { label: 'classical', stroke: t.potential, width: 1.25, points: { show: false } },
      ],
      hooks: { drawAxes: [(u) => drawVLine(u, markerRef.current, withAlpha(t.energy, 0.75))] },
    };
    return o;
  }, [log, isEnergy]);

  const onDraw = useCallback((u: uPlot) => {
    const b = { ox: u.over.offsetLeft, oy: u.over.offsetTop, w: u.over.clientWidth, h: u.over.clientHeight };
    setBox((p) => (p && p.ox === b.ox && p.oy === b.oy && p.w === b.w && p.h === b.h ? p : b));
  }, []);

  const setFromPointer = (clientX: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const [lo, hi] = rangeRef.current;
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    setParam(isEnergy ? 'energy_ev' : 'barrier_width_nm', lo + f * (hi - lo));
  };

  const at = (arr: ArrayLike<number | null | undefined>): number | null => {
    if (!study) return null;
    let best = 0;
    for (let i = 1; i < study.x.length; i++) if (Math.abs((study.x[i] ?? 0) - current) < Math.abs((study.x[best] ?? 0) - current)) best = i;
    return arr[best] ?? null;
  };
  const fmtT = (v: number | null) => (v === null ? '—' : v < 1e-3 ? v.toExponential(2) : v.toFixed(4));
  const skipped = study ? study.fdm.filter((v) => v === null).length : 0;

  return (
    <Pane
      title={isEnergy ? 'stage · T(E) sweep' : 'stage · T(a) sweep'}
      id="stage"
      className="qt-scope"
      bodyClassName="flex flex-col overflow-hidden"
      actions={
        <>
          <span className="hidden items-center gap-2 text-[10px] text-muted sm:flex">
            <span className="text-psi-re">── FDM</span>
            <span className="text-energy">╌╌ analytic / TMM</span>
            <span className="text-potential">── classical</span>
          </span>
          <button
            type="button"
            aria-pressed={log}
            onClick={() => setLog((v) => !v)}
            className={cn(
              'qt-fade h-5 rounded-qt border px-1.5 text-[10px]',
              log ? 'border-psi-re/60 text-psi-re' : 'border-line text-muted hover:text-fg',
            )}
          >
            log T
          </button>
        </>
      }
    >
      {!data ? (
        <EmptyState>{'err' in result ? <ErrorState code="SWEEP" message={result.err} /> : 'sweeping…'}</EmptyState>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1">
            <ScopePlot
              options={options}
              optionsKey={`sweep-${field}-${log}`}
              data={data}
              onDraw={onDraw}
              label={isEnergy ? 'Transmission versus energy' : 'Transmission versus barrier width'}
            >
              {clickable && box ? (
                <div
                  role="presentation"
                  className="pointer-events-auto absolute cursor-crosshair"
                  style={{ left: box.ox, top: box.oy, width: box.w, height: box.h }}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setDragging(true);
                    setFromPointer(e.clientX, e.currentTarget);
                  }}
                  onPointerMove={(e) => {
                    if (e.buttons) setFromPointer(e.clientX, e.currentTarget);
                  }}
                  onPointerUp={() => setDragging(false)}
                  onPointerCancel={() => setDragging(false)}
                />
              ) : null}
            </ScopePlot>
          </div>
          <p className="m-0 flex flex-wrap gap-x-4 gap-y-0.5 border-t border-line px-2 py-1 text-[11px] text-muted" role="status">
            <span>
              at {isEnergy ? 'E' : 'a'} = {current.toFixed(2)} {isEnergy ? 'eV' : 'nm'}:
            </span>
            <span className="text-psi-re">FDM {fmtT(at(study?.fdm ?? []))}</span>
            <span className="text-energy">ref {fmtT(at(study?.ref ?? []))}</span>
            <span>classical {at(data[3] ?? []) === 1 ? '1' : '0'}</span>
            {skipped > 0 ? <span className="text-warn">{skipped} points skipped (grid too large)</span> : null}
            <span className="ml-auto text-dim">{clickable ? 'click or drag the plot to set it' : 'a scales all layers together'}</span>
          </p>
        </div>
      )}
    </Pane>
  );
}
