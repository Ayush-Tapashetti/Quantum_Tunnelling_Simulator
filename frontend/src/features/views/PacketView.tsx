import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type uPlot from 'uplot';
import { usePrefersReducedMotion } from '../../components/adapters/hooks';
import { ScopePlot, type PlotData } from '../../components/adapters/ScopePlot';
import { EmptyState, ErrorState, IconButton, Pane, cn } from '../../components/ui/primitives';
import { ParamSlider } from '../../components/ui/Slider';
import {
  initialPacket,
  makePacketSetup,
  packetDensity,
  packetProbabilities,
  SIGMA_K0_RANGE,
  stepPacket,
  toCsv,
  type ComplexArray,
  type PacketProbabilities,
  type PacketSetup,
} from '../../domain';
import { useLabResult, useParams } from '../../state/useLabResult';
import { setCsvProvider } from '../export/registry';
import { axisStyle, tokens, withAlpha } from '../lab/plotTheme';

const SIM_SECONDS = 9; // real seconds for the whole run at 1×
const AMP = 0.9; // eV of vertical height for the initial packet peak
const SPEEDS = [0.5, 1, 2, 4] as const;

type Built = { ok: PacketSetup } | { err: string };

export function PacketView() {
  const params = useParams();
  const { shown } = useLabResult();
  const reduced = usePrefersReducedMotion();
  const [sigmaK0, setSigmaK0] = useState<number>(SIGMA_K0_RANGE.default);
  const [speed, setSpeed] = useState<number>(1);
  const [playing, setPlaying] = useState(!reduced);
  const [frame, setFrame] = useState<{ data: PlotData; probs: PacketProbabilities; t: number; done: boolean } | null>(null);
  const psiRef = useRef<ComplexArray | null>(null);
  const tRef = useRef(0);
  const setupRef = useRef<PacketSetup | null>(null);

  const built: Built = useMemo(() => {
    try {
      return { ok: makePacketSetup(params, sigmaK0) };
    } catch (e) {
      return { err: e instanceof Error ? e.message : String(e) };
    }
  }, [params, sigmaK0]);
  const setup = 'ok' in built ? built.ok : null;

  const xs = useMemo(() => {
    if (!setup) return null;
    const x = new Float64Array(setup.n);
    for (let j = 0; j < setup.n; j++) x[j] = setup.grid.x_min_nm + j * setup.h_nm;
    return x;
  }, [setup]);

  const peak = setup ? Math.pow(2 * Math.PI * setup.sigma_nm * setup.sigma_nm, -0.5) : 1;
  const vShown = useMemo(() => (setup ? Float64Array.from(setup.v_ev) : null), [setup]);

  const render = useCallback(
    (done: boolean) => {
      const s = setupRef.current;
      const psi = psiRef.current;
      if (!s || !psi || !xs || !vShown) return;
      const rho = packetDensity(s, psi);
      const y = new Float64Array(s.n);
      for (let j = 0; j < s.n; j++) y[j] = params.energy_ev + (AMP * (rho[j] ?? 0)) / peak;
      setFrame({ data: [xs, vShown, y], probs: packetProbabilities(s, psi), t: tRef.current * s.dt_fs, done });
    },
    [xs, vShown, peak, params.energy_ev],
  );

  // reset whenever the setup changes
  useEffect(() => {
    setupRef.current = setup;
    if (!setup) {
      psiRef.current = null;
      return;
    }
    psiRef.current = initialPacket(setup);
    tRef.current = 0;
    /* eslint-disable react-hooks/set-state-in-effect -- resetting an external simulation */
    render(false);
    setPlaying(!reduced);
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setup]);

  const totalSteps = setup ? Math.ceil(setup.t_total_fs / setup.dt_fs) : 0;

  const advance = useCallback(
    (steps: number) => {
      const s = setupRef.current;
      const psi = psiRef.current;
      if (!s || !psi) return true;
      const n = Math.min(steps, totalSteps - tRef.current);
      if (n > 0) stepPacket(s, psi, n);
      tRef.current += Math.max(0, n);
      const done = tRef.current >= totalSteps;
      render(done);
      return done;
    },
    [render, totalSteps],
  );

  useEffect(() => {
    if (!playing || !setup) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dtReal = Math.min(0.05, (now - last) / 1000);
      last = now;
      const stepsPerSecond = (totalSteps / SIM_SECONDS) * speed;
      if (advance(Math.max(1, Math.round(stepsPerSecond * dtReal)))) {
        setPlaying(false);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, setup, speed, totalSteps, advance]);

  const restart = () => {
    if (!setup) return;
    psiRef.current = initialPacket(setup);
    tRef.current = 0;
    render(false);
    setPlaying(true);
  };

  useEffect(() => {
    if (!frame || !setup) {
      setCsvProvider(null);
      return;
    }
    setCsvProvider({
      filename: 'qts-packet-snapshot.csv',
      build: () => {
        const psi = psiRef.current;
        if (!xs || !psi) return '';
        return toCsv([
          { name: 'x_nm', values: xs },
          { name: 'prob_density', values: packetDensity(setup, psi) },
          { name: 'V_eV', values: setup.v_ev },
        ]);
      },
    });
    return () => setCsvProvider(null);
  }, [frame, setup, xs]);

  const profile = shown?.run.potential.profile;

  const options = useMemo(() => {
    if (!setup) return null;
    const t = tokens();
    const vmax = Math.max(params.energy_ev, params.barrier_height_ev);
    const vmin = params.preset_key === 'tilted' ? -(params.bias_ev ?? 0) : 0;
    const o: Omit<uPlot.Options, 'width' | 'height'> = {
      cursor: { show: false },
      legend: { show: false },
      padding: [8, 12, 0, 0],
      scales: {
        x: { time: false, range: () => [setup.grid.x_min_nm, setup.grid.x_max_nm] },
        y: { range: () => [vmin - 0.2, vmax + AMP * 2.5] },
      },
      axes: [
        { ...axisStyle(t), size: 34, label: 'x (nm)', labelSize: 14 },
        { ...axisStyle(t), size: 44, label: 'V, E + |ψ|² (eV)', labelSize: 14, values: (_u, v) => v.map((n) => n.toFixed(1)) },
      ],
      series: [
        {},
        { label: 'V(x)', stroke: t.potential, width: 1.5, fill: withAlpha(t.potential, 0.3), points: { show: false } },
        { label: '|ψ|²', stroke: t.prob, width: 1.75, points: { show: false } },
      ],
      hooks: {
        drawAxes: [
          (u) => {
            const { ctx } = u;
            ctx.save();
            ctx.fillStyle = withAlpha(t.potential, 0.12);
            for (const sg of profile ?? []) {
              if (sg.v0 === 0 && sg.v1 === 0) continue;
              const x0 = u.valToPos(sg.x0, 'x', true);
              const x1 = u.valToPos(sg.x1, 'x', true);
              ctx.fillRect(x0, u.bbox.top, x1 - x0, u.bbox.height);
            }
            ctx.restore();
          },
          (u) => {
            const y = u.valToPos(params.energy_ev, 'y', true);
            const { ctx } = u;
            ctx.save();
            ctx.strokeStyle = withAlpha(t.energy, 0.6);
            ctx.lineWidth = 1.25;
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
    return o;
  }, [setup, profile, params.energy_ev, params.barrier_height_ev, params.bias_ev, params.preset_key]);

  const tStat = shown?.run.solution.transmission ?? null;
  const pct = (v: number) => `${(v * 100).toFixed(v > 0.9995 || v < 0.0005 ? 3 : 1)} %`;

  return (
    <Pane
      title="stage · wavepacket (Crank–Nicolson)"
      id="stage"
      className="qt-scope"
      bodyClassName="flex flex-col overflow-hidden"
      actions={
        <span className="hidden items-center gap-2 text-[10px] text-muted sm:flex">
          <span className="text-prob">── |ψ|²</span>
          <span className="text-energy">╌╌ E</span>
        </span>
      }
    >
      {!setup || !options || !frame ? (
        <EmptyState>{'err' in built ? <ErrorState code="PACKET" message={built.err} /> : 'preparing packet…'}</EmptyState>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-2 py-1">
            <IconButton label={playing ? 'Pause' : 'Play'} onClick={() => (frame.done ? restart() : setPlaying((p) => !p))}>
              {playing ? <Pause size={13} /> : <Play size={13} />}
            </IconButton>
            <IconButton label="Step" onClick={() => advance(Math.max(1, Math.round(totalSteps / 120)))}>
              <StepForward size={13} />
            </IconButton>
            <IconButton label="Restart" onClick={restart}>
              <RotateCcw size={13} />
            </IconButton>
            <div role="group" aria-label="Speed" className="flex items-center gap-0.5">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={speed === s}
                  onClick={() => setSpeed(s)}
                  className={cn(
                    'h-5 rounded-qt border px-1.5 text-[10px]',
                    speed === s ? 'border-psi-re/60 text-psi-re' : 'border-line text-muted hover:text-fg',
                  )}
                >
                  {s}×
                </button>
              ))}
            </div>
            <div className="ml-auto w-44 max-w-full">
              <ParamSlider
                id="param-sigma"
                label="Width σ·k₀"
                unit=""
                value={sigmaK0}
                min={SIGMA_K0_RANGE.min}
                max={SIGMA_K0_RANGE.max}
                step={0.5}
                format={(v) => v.toFixed(1)}
                onChange={setSigmaK0}
              />
            </div>
          </div>
          <div className="min-h-0 flex-1">
            <ScopePlot
              options={options}
              optionsKey={`packet-${params.key}-${setup.n}`}
              data={frame.data}
              label="Probability density of a moving Gaussian wavepacket"
            />
          </div>
          <p className="m-0 flex flex-wrap gap-x-4 gap-y-0.5 border-t border-line px-2 py-1 text-[11px] text-muted" role="status">
            <span>
              t = {frame.t.toFixed(1)} fs{frame.done ? ' · done' : ''}
            </span>
            <span>reflected {pct(frame.probs.left)}</span>
            <span>inside {pct(frame.probs.barrier)}</span>
            <span className="text-prob">transmitted {pct(frame.probs.right)}</span>
            {tStat !== null ? <span className="text-energy">stationary T(E) = {pct(tStat)}</span> : null}
            <span className="ml-auto text-dim">
              N {setup.n} · Δt {setup.dt_fs.toFixed(4)} fs
            </span>
          </p>
        </div>
      )}
    </Pane>
  );
}
