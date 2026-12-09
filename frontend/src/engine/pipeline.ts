/**
 * "Service" layer: the only caller of domain/. Turns SimulationParams into everything the UI
 * draws, memoised by params.key. It returns plain values, so it can move into a Web Worker
 * without UI changes.
 */
import {
  analyticRectT,
  classicalPredict,
  compareValidation,
  DomainError,
  PRESETS,
  runFdm,
  TOLERANCES,
  toPlotSeriesWithEnergy,
  transferMatrix,
  type ClassicalPrediction,
  type DomainErrorCode,
  type FdmRun,
  type PlotSeries,
  type SimulationParams,
  type ValidationResult,
} from '../domain';

export interface LabResult {
  readonly status: 'ok';
  readonly params: SimulationParams;
  readonly run: FdmRun;
  readonly classical: ClassicalPrediction;
  readonly validation: ValidationResult;
  readonly series: PlotSeries;
  readonly total_ms: number;
}

export interface LabError {
  readonly status: 'error';
  readonly params: SimulationParams;
  readonly code: DomainErrorCode | 'UNEXPECTED';
  readonly message: string;
}

export type LabOutcome = LabResult | LabError;

export interface Pipeline {
  run(p: SimulationParams): LabOutcome;
  clear(): void;
}

export function createPipeline(deps: { now?: () => number; cacheSize?: number; maxPlotPoints?: number } = {}): Pipeline {
  const now = deps.now ?? (() => 0);
  const cacheSize = deps.cacheSize ?? 64;
  const maxPts = deps.maxPlotPoints ?? 1500;
  const cache = new Map<string, LabOutcome>();

  function compute(p: SimulationParams): LabOutcome {
    const t0 = now();
    try {
      const run = runFdm(p, now);
      const { potential, solution, grid } = run;
      const preset = PRESETS[p.preset_key];
      const tmm = transferMatrix(potential.segments, p.energy_ev, potential.v_left_ev, potential.v_right_ev, p.mass_ratio);
      const analytic = preset.has_analytic ? analyticRectT(p.energy_ev, p.barrier_height_ev, p.barrier_width_nm, p.mass_ratio) : undefined;
      const validation = compareValidation(
        solution,
        {
          tmm,
          reference_kind: preset.piecewise_constant ? 'exact' : 'staircase',
          ...(analytic === undefined ? {} : { analytic_t: analytic }),
        },
        TOLERANCES,
      );
      const classical = classicalPredict(p, potential);
      const series = toPlotSeriesWithEnergy(solution, grid, potential, p.energy_ev, maxPts);
      return { status: 'ok', params: p, run, classical, validation, series, total_ms: now() - t0 };
    } catch (err) {
      if (err instanceof DomainError) return { status: 'error', params: p, code: err.code, message: err.message };
      return { status: 'error', params: p, code: 'UNEXPECTED', message: err instanceof Error ? err.message : String(err) };
    }
  }

  return {
    run(p) {
      const hit = cache.get(p.key);
      if (hit) {
        cache.delete(p.key);
        cache.set(p.key, hit);
        return hit;
      }
      const out = compute(p);
      cache.set(p.key, out);
      if (cache.size > cacheSize) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
      }
      return out;
    },
    clear: () => cache.clear(),
  };
}
