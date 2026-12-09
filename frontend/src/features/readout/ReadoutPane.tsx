import { useEffect, useRef, useState } from 'react';
import { Pane, cn } from '../../components/ui/primitives';
import type { Regime } from '../../domain';
import { useLabResult } from '../../state/useLabResult';

const REGIME: Record<Regime, { tag: string; note: string }> = {
  tunneling: { tag: 'TUNNELING', note: 'E is below the barrier top. Classically blocked, but ψ leaks through.' },
  over_barrier: { tag: 'OVER-BARRIER', note: 'E is above the barrier top. Classically it passes, yet part of the wave still reflects.' },
  no_channel: { tag: 'NO CHANNEL', note: 'E is below the right-hand potential: nothing can propagate on the right.' },
};

const fmt = (x: number) => (x >= 0.001 || x === 0 ? x.toFixed(4) : x.toExponential(2));

function Meter({ value, color }: { value: number; color: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-line" aria-hidden>
      <div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, value * 100))}%`, background: color }} />
    </div>
  );
}

export function ReadoutPane({ compact = false }: { compact?: boolean }) {
  const { shown } = useLabResult();
  const regime = shown?.classical.regime;
  const prev = useRef(regime);
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    if (prev.current !== regime) setPulse((n) => n + 1);
    prev.current = regime;
  }, [regime]);
  if (!shown) return <Pane title="readout">{null}</Pane>;
  const s = shown.run.solution;
  const c = shown.classical;
  const r = REGIME[c.regime];
  const blocked = c.transmission === 0;
  return (
    <Pane title="readout · quantum vs classical" id="readout">
      <div className="flex flex-col gap-3 p-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="qt-label m-0">T transmitted</p>
            <p className={cn('m-0 leading-tight text-psi-re', compact ? 'text-3xl' : 'text-[40px]')} data-testid="readout-T">
              {fmt(s.transmission)}
            </p>
            <Meter value={s.transmission} color="var(--qt-psi-re)" />
          </div>
          <div>
            <p className="qt-label m-0">R reflected</p>
            <p className={cn('m-0 leading-tight text-prob', compact ? 'text-3xl' : 'text-[40px]')} data-testid="readout-R">
              {fmt(s.reflection)}
            </p>
            <Meter value={s.reflection} color="var(--qt-prob)" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-qt border border-line p-2">
            <p className="qt-label m-0">quantum</p>
            <p className="m-0 text-[12px] text-fg">T = {fmt(s.transmission)}</p>
            <p className="m-0 mt-1 inline-block rounded-[3px] bg-psi-re/15 px-1 text-[10px] text-psi-re">{r.tag}</p>
          </div>
          <div key={pulse} className={cn('rounded-qt border p-2', pulse > 0 && 'qt-pulse', blocked ? 'border-fail/40' : 'border-pass/40')}>
            <p className="qt-label m-0">classical</p>
            <p className="m-0 text-[12px] text-fg" data-testid="classical-T">
              T = {c.transmission}
            </p>
            <p
              className={cn(
                'm-0 mt-1 inline-block rounded-[3px] px-1 text-[10px]',
                blocked ? 'bg-fail/15 text-fail' : 'bg-pass/15 text-pass',
              )}
            >
              {blocked ? 'BLOCKED' : 'PASSES'}
            </p>
          </div>
        </div>
        {compact ? null : <p className="m-0 text-[11px] leading-relaxed text-muted">{r.note}</p>}
      </div>
    </Pane>
  );
}
