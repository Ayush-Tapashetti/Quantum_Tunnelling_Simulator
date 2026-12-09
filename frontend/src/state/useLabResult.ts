import { useMemo, useState } from 'react';
import { createPipeline, type LabOutcome, type LabResult } from '../engine/pipeline';
import { selectParams, useLab } from './store';

const pipeline = createPipeline({ now: () => performance.now() });

export interface LabView {
  outcome: LabOutcome;
  /** Last successful result, kept on screen (dimmed) when the current params fail. */
  shown: LabResult | null;
}

/** Runs the engine synchronously for the current params (the solve is far under one frame). */
export function useLabResult(): LabView {
  const preset = useLab((s) => s.preset);
  const values = useLab((s) => s.values);
  const mass = useLab((s) => s.mass);
  const layers = useLab((s) => s.layers);
  const params = selectParams({ preset, values, mass, layers });
  const outcome = useMemo(() => pipeline.run(params), [params]);
  const [lastOk, setLastOk] = useState<LabResult | null>(null);
  if (outcome.status === 'ok' && outcome !== lastOk) setLastOk(outcome);
  return { outcome, shown: outcome.status === 'ok' ? outcome : lastOk };
}

/** Current SimulationParams for views that compute their own series (sweeps, convergence, packet). */
export function useParams() {
  const preset = useLab((s) => s.preset);
  const values = useLab((s) => s.values);
  const mass = useLab((s) => s.mass);
  const layers = useLab((s) => s.layers);
  return selectParams({ preset, values, mass, layers });
}
