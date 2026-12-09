import { useId, useMemo, useState } from 'react';
import { HBAR2_OVER_2ME } from '../../domain';
import { cn } from '../../components/ui/primitives';

function Range({
  label,
  value,
  min,
  max,
  step,
  onChange,
  text,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  text: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="flex justify-between text-[11px] text-muted">
        <span>{label}</span>
        <span className="text-fg">{text}</span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--qt-psi-re)]"
      />
    </div>
  );
}

const box = 'my-4 rounded-qt border border-line bg-pane-2 p-3';

/** Inside a barrier |ψ|² falls like e^(−2κx): drag the gap V₀ − E and the width to see how fast T collapses. */
export function DecayDemo() {
  const [gap, setGap] = useState(0.5);
  const [a, setA] = useState(0.6);
  const [mass, setMass] = useState(1);
  const kappa = Math.sqrt((mass * gap) / HBAR2_OVER_2ME);
  const e = 1; // illustrative: V0 = E + gap with E = 1 eV
  const v0 = e + gap;
  const tApprox = ((16 * e * gap) / (v0 * v0)) * Math.exp(-2 * kappa * a);
  const xMax = 1.5;
  const pts = Array.from({ length: 60 }, (_, i) => {
    const x = (i / 59) * xMax;
    return `${(x / xMax) * 300},${70 - 60 * Math.exp(-2 * kappa * x)}`;
  }).join(' ');
  return (
    <figure className={box} aria-label="Interactive: decay of the wavefunction inside a barrier">
      <div className="grid gap-3 sm:grid-cols-3">
        <Range label="gap V₀ − E" value={gap} min={0.05} max={3} step={0.05} onChange={setGap} text={`${gap.toFixed(2)} eV`} />
        <Range label="width a" value={a} min={0.1} max={2} step={0.05} onChange={setA} text={`${a.toFixed(2)} nm`} />
        <Range label="mass m" value={mass} min={1} max={20} step={1} onChange={setMass} text={`${mass} mₑ`} />
      </div>
      <svg
        viewBox="0 0 300 76"
        className="mt-3 h-24 w-full"
        role="img"
        aria-label="Probability density falling exponentially inside the barrier"
      >
        <rect x="0" y="0" width={Math.min(300, (a / xMax) * 300)} height="76" fill="var(--qt-potential)" opacity="0.18" />
        <polyline points={pts} fill="none" stroke="var(--qt-prob)" strokeWidth="2" />
      </svg>
      <p className="m-0 mt-2 text-[12px] text-muted">
        κ = √(m(V₀−E)/C) = <span className="text-fg">{kappa.toFixed(2)} nm⁻¹</span> · |ψ|² halves every{' '}
        <span className="text-fg">{((Math.LN2 / (2 * kappa)) * 1000).toFixed(0)} pm</span> · T ≈{' '}
        <span className="text-prob">{tApprox < 1e-3 ? tApprox.toExponential(2) : tApprox.toFixed(4)}</span> (E = 1 eV)
      </p>
    </figure>
  );
}

/** A 4-unknown tridiagonal system solved step by step with the Thomas recurrences (real numbers; the app uses complex ones). */
export function ThomasDemo() {
  const a = [0, -1, -1, -1];
  const b = [2, 2, 2, 2];
  const c = [-1, -1, -1, 0];
  const d = [1, 0, 0, 1];
  const rows = useMemo(() => {
    const cp: number[] = [];
    const dp: number[] = [];
    b.forEach((bj, j) => {
      const m = bj - (j > 0 ? (a[j] ?? 0) * (cp[j - 1] ?? 0) : 0);
      cp[j] = (c[j] ?? 0) / m;
      dp[j] = ((d[j] ?? 0) - (j > 0 ? (a[j] ?? 0) * (dp[j - 1] ?? 0) : 0)) / m;
    });
    const x: number[] = [];
    for (let j = 3; j >= 0; j--) x[j] = (dp[j] ?? 0) - (j < 3 ? (cp[j] ?? 0) * (x[j + 1] ?? 0) : 0);
    return { cp, dp, x };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [step, setStep] = useState(0); // 0..8: 4 forward rows then 4 back-substitution rows
  const f = (v: number | undefined) => (v === undefined ? '' : v.toFixed(4));
  return (
    <figure className={box} aria-label="Interactive: Thomas algorithm step by step">
      <p className="m-0 text-[12px] text-muted">
        System: −x<sub>j−1</sub> + 2x<sub>j</sub> − x<sub>j+1</sub> = d<sub>j</sub>, with d = (1, 0, 0, 1).
      </p>
      <table className="mt-2 w-full border-collapse text-[12px]">
        <caption className="sr-only">Forward elimination and back substitution</caption>
        <thead>
          <tr className="text-left text-dim">
            <th className="py-0.5 pr-3 font-normal">row j</th>
            <th className="pr-3 font-normal">
              c′<sub>j</sub>
            </th>
            <th className="pr-3 font-normal">
              d′<sub>j</sub>
            </th>
            <th className="font-normal">
              x<sub>j</sub>
            </th>
          </tr>
        </thead>
        <tbody>
          {[0, 1, 2, 3].map((j) => (
            <tr key={j} className="border-t border-line">
              <td className="py-0.5 pr-3 text-muted">{j}</td>
              <td className={cn('pr-3', step > j ? 'text-psi-re' : 'text-dim')}>{step > j ? f(rows.cp[j]) : '·'}</td>
              <td className={cn('pr-3', step > j ? 'text-psi-re' : 'text-dim')}>{step > j ? f(rows.dp[j]) : '·'}</td>
              <td className={cn(step >= 5 + (3 - j) ? 'text-prob' : 'text-dim')}>{step >= 5 + (3 - j) ? f(rows.x[j]) : '·'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="m-0 mt-2 min-h-8 text-[12px] text-muted" role="status">
        {step === 0 && 'Press step. Forward sweep: remove the lower diagonal row by row.'}
        {step >= 1 && step <= 4 && `Forward row ${step - 1}: m = b − a·c′ᵢ₋₁, then c′ = c/m and d′ = (d − a·d′ᵢ₋₁)/m.`}
        {step >= 5 && step <= 8 && 'Back substitution from the last row: x_j = d′_j − c′_j · x_{j+1}.'}
        {step > 8 && 'Done: x = (1, 1, 1, 1). Check: row 0 is 2·1 − 1 = 1 ✓.'}
      </p>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={() => setStep((s) => Math.min(9, s + 1))}
          disabled={step >= 9}
          className="h-6 rounded-qt border border-line px-2 text-[11px] text-muted hover:text-fg disabled:opacity-40"
        >
          step
        </button>
        <button
          type="button"
          onClick={() => setStep(0)}
          className="h-6 rounded-qt border border-line px-2 text-[11px] text-muted hover:text-fg"
        >
          reset
        </button>
      </div>
    </figure>
  );
}

/** Sampling a wave on the grid: points per wavelength and the discrete-vs-continuum wavenumber. */
export function GridDemo() {
  const [kh, setKh] = useState(0.4);
  const ppw = (2 * Math.PI) / kh;
  const qh = Math.acos(1 - (kh * kh) / 2);
  const err = (qh - kh) / kh;
  const W = 300;
  const cycles = 2.5;
  const k = (2 * Math.PI * cycles) / W;
  const line = Array.from({ length: 151 }, (_, i) => `${i * 2},${40 - 32 * Math.sin(k * i * 2)}`).join(' ');
  const step = kh / k; // pixels per grid step
  const dots = Array.from({ length: Math.min(160, Math.floor(W / step) + 1) }, (_, j) => ({
    x: j * step,
    y: 40 - 32 * Math.sin(k * j * step),
  }));
  return (
    <figure className={box} aria-label="Interactive: grid resolution">
      <Range label="k·h (phase advance per grid step)" value={kh} min={0.05} max={1.5} step={0.05} onChange={setKh} text={kh.toFixed(2)} />
      <svg viewBox="0 0 300 80" className="mt-3 h-24 w-full" role="img" aria-label="A sine wave sampled at grid points">
        <polyline points={line} fill="none" stroke="var(--qt-psi-re)" strokeWidth="1.5" opacity="0.8" />
        {dots.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="2.2" fill="var(--qt-energy)" />
        ))}
      </svg>
      <p className="m-0 mt-2 text-[12px] text-muted">
        <span className="text-fg">{ppw.toFixed(1)}</span> points per wavelength · discrete wavenumber is off by{' '}
        <span className={cn(Math.abs(err) < 0.005 ? 'text-pass' : Math.abs(err) < 0.03 ? 'text-warn' : 'text-fail')}>
          {(err * 100).toFixed(2)} %
        </span>{' '}
        (≈ (kh)²/24). The app keeps k·h ≤ 0.1, which is about 0.04 %.
      </p>
    </figure>
  );
}
