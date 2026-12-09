import { DEFAULT_LAYERS, LAYER_V, LAYER_W, makeParams, MASS_RANGE, MAX_LAYERS, PRESET_KEYS, PRESETS } from './presets';
import type { Layer, ParamName, PresetKey, SimulationParams } from './types';

export type ViewKey = 'lab' | 'sweepE' | 'sweepA' | 'packet' | 'converge';
export const VIEW_KEYS: readonly ViewKey[] = ['lab', 'sweepE', 'sweepA', 'packet', 'converge'];

/** Everything the URL carries. */
export interface ShareState {
  readonly view: ViewKey;
  readonly preset: PresetKey;
  readonly values: Readonly<Partial<Record<ParamName, number>>>;
  readonly mass: number;
  readonly layers: readonly Layer[];
}

const KEYS: Readonly<Record<ParamName, string>> = {
  energy_ev: 'E',
  barrier_height_ev: 'V',
  barrier_width_nm: 'a',
  well_width_nm: 'w',
  bias_ev: 'b',
};

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const round = (v: number): number => Math.round(v * 1e4) / 1e4;

/** Query string (no leading "?") for the current state. Only the preset's own parameters are written. */
export function encodeShareState(s: ShareState): string {
  const q = new URLSearchParams();
  q.set('p', s.preset);
  if (s.view !== 'lab') q.set('v', s.view);
  for (const spec of PRESETS[s.preset].param_schema) {
    const val = s.values[spec.name];
    if (val !== undefined) q.set(KEYS[spec.name], String(round(val)));
  }
  if (s.mass !== 1) q.set('m', String(round(s.mass)));
  if (s.preset === 'custom') q.set('L', s.layers.map((l) => `${round(l.w)}:${round(l.v)}`).join(','));
  return q.toString();
}

/**
 * Parses a query string. Anything missing, malformed or out of range falls back to the default or is
 * clamped to the slider limits, so a hand-edited or hostile URL can never reach the solver with
 * unphysical values.
 */
export function decodeShareState(search: string): ShareState {
  const q = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const pRaw = q.get('p');
  const preset = PRESET_KEYS.find((k) => k === pRaw) ?? 'rect';
  const vRaw = q.get('v');
  const view = VIEW_KEYS.find((k) => k === vRaw) ?? 'lab';
  const values: Partial<Record<ParamName, number>> = {};
  for (const spec of PRESETS[preset].param_schema) {
    const raw = q.get(KEYS[spec.name]);
    const n = raw === null || raw.trim() === '' ? NaN : Number(raw);
    values[spec.name] = Number.isFinite(n) ? clamp(n, spec.min, spec.max) : spec.default;
  }
  const mRaw = q.get('m');
  const mNum = mRaw === null || mRaw.trim() === '' ? NaN : Number(mRaw);
  const mass = Number.isFinite(mNum) ? clamp(mNum, MASS_RANGE.min, MASS_RANGE.max) : 1;
  return { view, preset, values, mass, layers: preset === 'custom' ? parseLayers(q.get('L')) : DEFAULT_LAYERS };
}

function parseLayers(raw: string | null): readonly Layer[] {
  if (!raw) return DEFAULT_LAYERS;
  const out: Layer[] = [];
  for (const part of raw.split(',').slice(0, MAX_LAYERS)) {
    const [w, v] = part.split(':').map(Number);
    if (w === undefined || v === undefined || !Number.isFinite(w) || !Number.isFinite(v)) continue;
    out.push({ w: clamp(w, LAYER_W.min, LAYER_W.max), v: clamp(v, LAYER_V.min, LAYER_V.max) });
  }
  return out.length > 0 ? out : DEFAULT_LAYERS;
}

/** SimulationParams for a decoded state. */
export function paramsFromShare(s: ShareState): SimulationParams {
  return makeParams(s.preset, { ...s.values, mass_ratio: s.mass, layers: s.layers });
}
