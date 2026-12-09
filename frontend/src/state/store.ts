import { create } from 'zustand';
import {
  DEFAULT_LAYERS,
  LAYER_V,
  LAYER_W,
  makeParams,
  MASS_RANGE,
  MAX_LAYERS,
  PRESET_KEYS,
  PRESETS,
  type Layer,
  type ParamName,
  type PresetKey,
  type ShareState,
  type SimulationParams,
  type ViewKey,
} from '../domain';

type Values = Record<PresetKey, Partial<Record<ParamName, number>>>;

const defaults = (): Values => {
  const out = {} as Values;
  for (const k of PRESET_KEYS) out[k] = Object.fromEntries(PRESETS[k].param_schema.map((s) => [s.name, s.default]));
  return out;
};

export interface LabState {
  view: ViewKey;
  preset: PresetKey;
  values: Values;
  mass: number;
  layers: readonly Layer[];
  dragging: boolean;
  validationOpen: boolean;
  methodOpen: boolean;
  paletteOpen: boolean;
  helpOpen: boolean;
  controlsSheetOpen: boolean;
  setView: (v: ViewKey) => void;
  setPreset: (p: PresetKey) => void;
  setMass: (m: number) => void;
  setLayer: (i: number, patch: Partial<Layer>) => void;
  addLayer: () => void;
  removeLayer: (i: number) => void;
  hydrate: (s: ShareState) => void;
  setParam: (name: ParamName, value: number) => void;
  nudge: (name: ParamName, steps: number) => void;
  reset: () => void;
  setDragging: (d: boolean) => void;
  toggle: (k: 'validationOpen' | 'methodOpen' | 'paletteOpen' | 'helpOpen' | 'controlsSheetOpen', v?: boolean) => void;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const snap = (v: number, step: number) => Math.round(v / step) * step;

export const useLab = create<LabState>((set, get) => ({
  view: 'lab',
  preset: 'rect',
  values: defaults(),
  mass: 1,
  layers: DEFAULT_LAYERS,
  dragging: false,
  validationOpen: true,
  methodOpen: false,
  paletteOpen: false,
  helpOpen: false,
  controlsSheetOpen: false,
  setView: (view) => set({ view }),
  setPreset: (preset) => set({ preset }),
  setMass: (m) => set({ mass: +clamp(m, MASS_RANGE.min, MASS_RANGE.max).toPrecision(5) }),
  setLayer: (i, patch) => {
    const { layers } = get();
    const cur = layers[i];
    if (!cur) return;
    const w = patch.w === undefined ? cur.w : +clamp(snap(patch.w, LAYER_W.step), LAYER_W.min, LAYER_W.max).toFixed(4);
    const v = patch.v === undefined ? cur.v : +clamp(snap(patch.v, LAYER_V.step), LAYER_V.min, LAYER_V.max).toFixed(4);
    if (w === cur.w && v === cur.v) return;
    set({ layers: layers.map((l, k) => (k === i ? { w, v } : l)) });
  },
  addLayer: () => {
    const { layers } = get();
    if (layers.length >= MAX_LAYERS) return;
    set({ layers: [...layers, { w: 0.3, v: 1 }] });
  },
  removeLayer: (i) => {
    const { layers } = get();
    if (layers.length <= 1) return;
    set({ layers: layers.filter((_, k) => k !== i) });
  },
  hydrate: (st) =>
    set((cur) => ({
      view: st.view,
      preset: st.preset,
      mass: st.mass,
      layers: st.layers,
      values: { ...cur.values, [st.preset]: { ...cur.values[st.preset], ...st.values } },
    })),
  setParam: (name, value) => {
    const { preset, values } = get();
    const spec = PRESETS[preset].param_schema.find((s) => s.name === name);
    if (!spec) return;
    const v = +clamp(snap(value, spec.step), spec.min, spec.max).toFixed(6);
    if (values[preset][name] === v) return;
    set({ values: { ...values, [preset]: { ...values[preset], [name]: v } } });
  },
  nudge: (name, steps) => {
    const { preset, values, setParam } = get();
    const spec = PRESETS[preset].param_schema.find((s) => s.name === name);
    if (!spec) return;
    setParam(name, (values[preset][name] ?? spec.default) + steps * spec.step);
  },
  reset: () => {
    const { preset, values } = get();
    set({ values: { ...values, [preset]: defaults()[preset] }, ...(preset === 'custom' ? { layers: DEFAULT_LAYERS } : {}) });
  },
  setDragging: (dragging) => set({ dragging }),
  toggle: (k, v) => set((s) => ({ [k]: v ?? !s[k] }) as Partial<LabState>),
}));

/** Current SimulationParams (stable identity per key). */
let lastKey = '';
let lastParams: SimulationParams | null = null;
export function selectParams(s: Pick<LabState, 'preset' | 'values' | 'mass' | 'layers'>): SimulationParams {
  const p = makeParams(s.preset, { ...s.values[s.preset], mass_ratio: s.mass, layers: s.layers });
  if (p.key === lastKey && lastParams) return lastParams;
  lastKey = p.key;
  lastParams = p;
  return p;
}
