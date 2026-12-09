import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type uPlot from 'uplot';
import { ScopePlot, type PlotData } from '../../components/adapters/ScopePlot';
import { Pane, EmptyState } from '../../components/ui/primitives';
import { LAYER_V, LAYER_W, PRESETS, type ParamName, type PresetKey } from '../../domain';
import { useLab } from '../../state/store';
import { useLabResult } from '../../state/useLabResult';
import { toCsv } from '../../domain';
import { setCsvProvider } from '../export/registry';
import { DragHandle } from './DragHandle';
import { axisStyle, shadeBarrier, tokens, withAlpha } from './plotTheme';

/** Fixed axis ranges per preset so dragging a handle never rescales the plot under the pointer. */
const X_RANGE: Record<PresetKey, [number, number]> = { rect: [-1, 3], double: [-1, 6], tilted: [-1, 3], custom: [-1, 3] };
const Y_RANGE: Record<PresetKey, [number, number]> = {
  rect: [-0.2, 4.2],
  double: [-0.2, 4.2],
  tilted: [-3.2, 4.2],
  custom: [-0.2, 4.2],
};
const PSI_AMP = 0.35; // eV of vertical offset per unit |ψ| (draws ψ around the E line)

interface Box {
  ox: number;
  oy: number;
  w: number;
  h: number;
}

const dec = (step: number) => Math.max(0, -Math.floor(Math.log10(step)));

export function Stage() {
  const { shown, outcome } = useLabResult();
  const preset = useLab((s) => s.preset);
  const values = useLab((s) => s.values[preset]);
  const setParam = useLab((s) => s.setParam);
  const nudge = useLab((s) => s.nudge);
  const setDragging = useLab((s) => s.setDragging);
  const layers = useLab((s) => s.layers);
  const setLayer = useLab((s) => s.setLayer);
  const [box, setBox] = useState<Box | null>(null);
  const shownRef = useRef(shown);
  useLayoutEffect(() => {
    shownRef.current = shown;
  });

  const customExtent = layers.reduce((t, l) => t + l.w, 0);
  useEffect(() => {
    if (!shown) return;
    const s = shown.series;
    setCsvProvider({
      filename: 'qts-wavefunction.csv',
      build: () =>
        toCsv([
          { name: 'x_nm', values: s.x },
          { name: 'V_eV', values: s.v },
          { name: 'Re_psi', values: s.psi_re },
          { name: 'Im_psi', values: s.psi_im },
          { name: 'prob_density', values: s.prob_density },
        ]),
    });
    return () => setCsvProvider(null);
  }, [shown]);

  const [xMin, xMax] = preset === 'custom' ? [-1, Math.max(3, Math.ceil(customExtent + 0.5))] : X_RANGE[preset];
  const [yMin, yMax] = Y_RANGE[preset];

  const onDraw = useCallback((u: uPlot) => {
    const b = { ox: u.over.offsetLeft, oy: u.over.offsetTop, w: u.over.clientWidth, h: u.over.clientHeight };
    setBox((p) => (p && p.ox === b.ox && p.oy === b.oy && p.w === b.w && p.h === b.h ? p : b));
  }, []);

  const top = useMemo(() => {
    const t = tokens();
    const options: Omit<uPlot.Options, 'width' | 'height'> = {
      cursor: { show: false },
      legend: { show: false },
      padding: [8, 12, 0, 0],
      scales: { x: { time: false, range: () => [xMin, xMax] }, y: { range: () => [yMin, yMax] } },
      axes: [
        { ...axisStyle(t), size: 22, values: (_u, v) => v.map((n) => n.toFixed(1)) },
        { ...axisStyle(t), size: 44, label: 'E, V (eV)', labelSize: 14, values: (_u, v) => v.map((n) => n.toFixed(1)) },
      ],
      series: [
        {},
        { label: 'V(x)', stroke: t.potential, width: 1.5, fill: withAlpha(t.potential, 0.3), points: { show: false } },
        { label: 'Re ψ', stroke: t.psiRe, width: 1.5, points: { show: false } },
        { label: 'Im ψ', stroke: t.psiIm, width: 1.25, dash: [5, 4], points: { show: false } },
      ],
      hooks: {
        drawAxes: [
          (u) => {
            const s = shownRef.current;
            if (!s) return;
            shadeBarrier(() => s.run.potential.profile, withAlpha(t.potential, 0.12))(u);
            const { ctx } = u;
            const y = u.valToPos(s.params.energy_ev, 'y', true);
            ctx.save();
            ctx.strokeStyle = withAlpha(t.energy, 0.75);
            ctx.lineWidth = 1.5;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(u.bbox.left, y);
            ctx.lineTo(u.bbox.left + u.bbox.width, y);
            ctx.stroke();
            ctx.restore();
          },
        ],
      },
    };
    return options;
  }, [xMin, xMax, yMin, yMax]);

  const bottom = useMemo(() => {
    const t = tokens();
    const options: Omit<uPlot.Options, 'width' | 'height'> = {
      cursor: { show: false },
      legend: { show: false },
      padding: [6, 12, 0, 0],
      scales: { x: { time: false, range: () => [xMin, xMax] }, y: { range: (_u, _lo, hi) => [0, Math.max(1.2, hi * 1.1)] } },
      axes: [
        { ...axisStyle(t), size: 30, label: 'x (nm)', labelSize: 14, values: (_u, v) => v.map((n) => n.toFixed(1)) },
        { ...axisStyle(t), size: 44, label: '|ψ|²', labelSize: 14, values: (_u, v) => v.map((n) => n.toFixed(1)) },
      ],
      series: [{}, { label: '|ψ|²', stroke: t.prob, width: 1.5, fill: withAlpha(t.prob, 0.18), points: { show: false } }],
      hooks: {
        drawAxes: [
          (u) => {
            const s = shownRef.current;
            if (s) shadeBarrier(() => s.run.potential.profile, withAlpha(t.potential, 0.12))(u);
          },
        ],
      },
    };
    return options;
  }, [xMin, xMax]);

  const topData: PlotData | null = useMemo(() => {
    if (!shown) return null;
    const s = shown.series;
    const e = shown.params.energy_ev;
    const re = new Float64Array(s.x.length);
    const im = new Float64Array(s.x.length);
    for (let i = 0; i < s.x.length; i++) {
      re[i] = e + PSI_AMP * (s.psi_re[i] ?? 0);
      im[i] = e + PSI_AMP * (s.psi_im[i] ?? 0);
    }
    return [s.x, s.v, re, im];
  }, [shown]);
  const bottomData: PlotData | null = useMemo(() => (shown ? [shown.series.x, shown.series.prob_density] : null), [shown]);

  if (!shown || !topData || !bottomData) {
    return (
      <Pane title="stage" id="stage">
        <EmptyState>{outcome.status === 'error' ? `ERR ${outcome.code}: ${outcome.message}` : 'solving…'}</EmptyState>
      </Pane>
    );
  }

  const spec = (n: ParamName) => PRESETS[preset].param_schema.find((s) => s.name === n);
  const p = shown.params;
  const a = p.barrier_width_nm;
  const xPx = (x: number) => (box ? box.ox + ((x - xMin) / (xMax - xMin)) * box.w : 0);
  const yPx = (y: number) => (box ? box.oy + ((yMax - y) / (yMax - yMin)) * box.h : 0);
  const xVal = (px: number) => xMin + ((px - (box?.ox ?? 0)) / (box?.w || 1)) * (xMax - xMin);
  const yVal = (px: number) => yMax - ((px - (box?.oy ?? 0)) / (box?.h || 1)) * (yMax - yMin);

  const handle = (
    name: ParamName,
    label: string,
    variant: 'energy-line' | 'plateau' | 'knob' | 'edge-tab',
    axis: 'x' | 'y',
    value: number,
    style: React.CSSProperties,
    toValue: (px: number) => number,
  ) => {
    const sp = spec(name);
    if (!sp || !box) return null;
    return (
      <DragHandle
        key={name + label}
        label={label}
        unit={sp.unit}
        value={value}
        min={sp.min}
        max={sp.max}
        axis={axis}
        variant={variant}
        style={style}
        toValue={toValue}
        onValue={(v) => setParam(name, v)}
        onNudge={(n) => nudge(name, n)}
        onDragChange={setDragging}
        decimals={dec(sp.step)}
      />
    );
  };

  const firstSeg = shown.run.potential.profile[0];
  const handles = box
    ? [
        handle(
          'energy_ev',
          'Energy E',
          'energy-line',
          'y',
          p.energy_ev,
          { left: box.ox, width: box.w, top: yPx(p.energy_ev) - 9, height: 18 },
          yVal,
        ),
        handle(
          'barrier_height_ev',
          'Height V₀',
          'plateau',
          'y',
          p.barrier_height_ev,
          { left: xPx(a * 0.5) - 20, width: 40, top: yPx(p.barrier_height_ev) - 9, height: 18 },
          yVal,
        ),
        handle(
          'barrier_width_nm',
          p.preset_key === 'double' ? 'Barrier a' : 'Width a',
          'edge-tab',
          'x',
          a,
          { left: xPx(a) - 9, width: 18, top: box.oy, height: box.h },
          (px) => xVal(px),
        ),
        ...(p.preset_key === 'double' && p.well_width_nm !== null
          ? [
              handle(
                'well_width_nm',
                'Gap w',
                'edge-tab',
                'x',
                p.well_width_nm,
                { left: xPx(a + p.well_width_nm) - 9, width: 18, top: box.oy, height: box.h },
                (px) => xVal(px) - a,
              ),
            ]
          : []),
        ...(p.preset_key === 'tilted' && p.bias_ev !== null && firstSeg
          ? [
              handle(
                'bias_ev',
                'Bias ΔV',
                'knob',
                'y',
                p.bias_ev,
                { left: xPx(a) - 10, width: 20, top: yPx(p.barrier_height_ev - p.bias_ev) - 10, height: 20 },
                (px) => p.barrier_height_ev - yVal(px),
              ),
            ]
          : []),
      ]
    : [];

  const layerHandles =
    box && p.preset_key === 'custom'
      ? (() => {
          let x0 = 0;
          return p.layers.flatMap((l, i) => {
            const start = x0;
            x0 += l.w;
            const common = { axis: 'y' as const, unit: 'eV', min: LAYER_V.min, max: LAYER_V.max, decimals: 2 };
            return [
              <DragHandle
                key={`lv${i}`}
                {...common}
                label={`Layer ${i + 1} height`}
                value={l.v}
                variant="plateau"
                style={{ left: xPx(start + l.w / 2) - 16, width: 32, top: yPx(l.v) - 9, height: 18 }}
                toValue={yVal}
                onValue={(v) => setLayer(i, { v })}
                onNudge={(n) => setLayer(i, { v: l.v + n * LAYER_V.step })}
                onDragChange={setDragging}
              />,
              <DragHandle
                key={`lw${i}`}
                axis="x"
                unit="nm"
                min={LAYER_W.min}
                max={LAYER_W.max}
                decimals={2}
                label={`Layer ${i + 1} width`}
                value={l.w}
                variant="edge-tab"
                style={{ left: xPx(start + l.w) - 9, width: 18, top: box.oy, height: box.h }}
                toValue={(px) => xVal(px) - start}
                onValue={(w) => setLayer(i, { w })}
                onNudge={(n) => setLayer(i, { w: l.w + n * LAYER_W.step })}
                onDragChange={setDragging}
              />,
            ];
          });
        })()
      : [];

  const dim = outcome.status === 'error' ? 'opacity-40' : '';
  void values;
  return (
    <Pane
      title="stage · V(x), Re ψ, Im ψ, |ψ|²"
      id="stage"
      className="qt-scope"
      bodyClassName="flex flex-col overflow-hidden"
      actions={
        <span className="hidden items-center gap-2 text-[10px] text-muted sm:flex">
          <span className="text-psi-re">── Re ψ</span>
          <span className="text-psi-im">╌╌ Im ψ</span>
          <span className="text-prob">▇ |ψ|²</span>
          <span className="text-energy">╌╌ E</span>
        </span>
      }
    >
      <div
        className={`flex min-h-0 flex-1 flex-col ${dim}`}
        role="group"
        aria-label="Potential and wavefunction plots. Drag the amber energy line and barrier handles to change the physics."
      >
        <div className="min-h-0 flex-[3]">
          <ScopePlot
            options={top}
            optionsKey={`top-${preset}`}
            data={topData}
            onDraw={onDraw}
            label="Potential V(x) with the energy line and wavefunction"
          >
            {handles}
            {layerHandles}
          </ScopePlot>
        </div>
        <div className="min-h-0 flex-[2]">
          <ScopePlot options={bottom} optionsKey={`bot-${preset}`} data={bottomData} label="Probability density of the wavefunction" />
        </div>
      </div>
    </Pane>
  );
}
