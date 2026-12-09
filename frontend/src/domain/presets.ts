import { InvalidParams } from './errors';
import type { BarrierPreset, Layer, ParamName, PresetKey, SimulationParams } from './types';

const E = { name: 'energy_ev', label: 'Energy E', unit: 'eV', min: 0.01, max: 4, step: 0.001 } as const;
const V0 = { name: 'barrier_height_ev', label: 'Height V₀', unit: 'eV', min: 0.1, max: 3, step: 0.01 } as const;

export const PRESETS: Readonly<Record<PresetKey, BarrierPreset>> = {
  rect: {
    key: 'rect',
    label: 'Rectangular',
    has_analytic: true,
    piecewise_constant: true,
    param_schema: [
      { ...E, default: 0.5 },
      { ...V0, default: 1 },
      { name: 'barrier_width_nm', label: 'Width a', unit: 'nm', min: 0.1, max: 2, step: 0.01, default: 0.6 },
    ],
  },
  double: {
    key: 'double',
    label: 'Double barrier',
    has_analytic: false,
    piecewise_constant: true,
    param_schema: [
      { ...E, default: 0.3 },
      { ...V0, default: 1 },
      { name: 'barrier_width_nm', label: 'Barrier a', unit: 'nm', min: 0.1, max: 1, step: 0.01, default: 0.3 },
      { name: 'well_width_nm', label: 'Gap w', unit: 'nm', min: 0.2, max: 3, step: 0.01, default: 1 },
    ],
  },
  tilted: {
    key: 'tilted',
    label: 'Field-tilted',
    has_analytic: false,
    piecewise_constant: false,
    param_schema: [
      { ...E, default: 0.5 },
      { ...V0, default: 1.2 },
      { name: 'barrier_width_nm', label: 'Width a', unit: 'nm', min: 0.1, max: 2, step: 0.01, default: 1 },
      { name: 'bias_ev', label: 'Bias ΔV', unit: 'eV', min: 0, max: 3, step: 0.01, default: 0.8 },
    ],
  },
  custom: {
    key: 'custom',
    label: 'Custom layers',
    has_analytic: false,
    piecewise_constant: true,
    param_schema: [{ ...E, default: 0.5 }],
  },
};

export const PRESET_KEYS: readonly PresetKey[] = ['rect', 'double', 'tilted', 'custom'];

/** Limits for the custom layer editor. */
export const MAX_LAYERS = 6;
export const LAYER_W = { min: 0.05, max: 1.2, step: 0.01 } as const;
export const LAYER_V = { min: 0, max: 3, step: 0.01 } as const;
export const DEFAULT_LAYERS: readonly Layer[] = [
  { w: 0.4, v: 1 },
  { w: 0.4, v: 0 },
  { w: 0.4, v: 1.5 },
];

/** Particle presets (mass in electron masses) and the slider range for a custom mass. */
export const PARTICLES = [
  { key: 'electron', label: 'Electron', mass: 1 },
  { key: 'proton', label: 'Proton', mass: 1836.15267 },
  { key: 'alpha', label: 'Alpha', mass: 7294.29954 },
] as const;
export const MASS_RANGE = { min: 0.05, max: 10000 } as const;

type ParamValues = Partial<Record<ParamName, number>> & {
  mass_ratio?: number;
  lead_padding_nm?: number;
  layers?: readonly Layer[];
};

/** Builds a SimulationParams with a deterministic key; missing values take the preset defaults. */
export function makeParams(preset: PresetKey, values: ParamValues = {}): SimulationParams {
  const spec = PRESETS[preset];
  if (!spec) throw new InvalidParams(`unknown preset ${String(preset)}`);
  const pick = (n: ParamName): number | null => {
    const s = spec.param_schema.find((p) => p.name === n);
    if (!s) return null;
    return values[n] ?? s.default;
  };
  const layers: readonly Layer[] = preset === 'custom' ? (values.layers ?? DEFAULT_LAYERS) : [];
  const custom = preset === 'custom';
  const core = {
    preset_key: preset,
    energy_ev: pick('energy_ev') ?? 0,
    barrier_height_ev: custom ? Math.max(0, ...layers.map((l) => l.v)) : (pick('barrier_height_ev') ?? 0),
    barrier_width_nm: custom ? layers.reduce((s, l) => s + l.w, 0) : (pick('barrier_width_nm') ?? 0),
    well_width_nm: pick('well_width_nm'),
    bias_ev: pick('bias_ev'),
    mass_ratio: values.mass_ratio ?? 1,
    lead_padding_nm: values.lead_padding_nm ?? 1,
    layers,
  };
  return { key: paramsKey(core), ...core };
}

export function paramsKey(p: Omit<SimulationParams, 'key'>): string {
  return [
    p.preset_key,
    p.energy_ev,
    p.barrier_height_ev,
    p.barrier_width_nm,
    p.well_width_nm,
    p.bias_ev,
    p.mass_ratio,
    p.lead_padding_nm,
    p.layers.map((l) => `${l.w}:${l.v}`).join(','),
  ].join('|');
}

/** Total length of the barrier region (between the leads), nm. */
export function barrierExtent(p: SimulationParams): number {
  return p.preset_key === 'double' ? 2 * p.barrier_width_nm + (p.well_width_nm ?? 0) : p.barrier_width_nm;
}

/** Copy of `p` with some fields replaced; derived fields (key, custom width/height) are rebuilt. */
export function paramsWith(
  p: SimulationParams,
  patch: Partial<Record<ParamName, number>> & { mass_ratio?: number; layers?: readonly Layer[] },
): SimulationParams {
  return makeParams(p.preset_key, {
    energy_ev: p.energy_ev,
    barrier_height_ev: p.barrier_height_ev,
    barrier_width_nm: p.barrier_width_nm,
    well_width_nm: p.well_width_nm ?? undefined,
    bias_ev: p.bias_ev ?? undefined,
    mass_ratio: p.mass_ratio,
    lead_padding_nm: p.lead_padding_nm,
    layers: p.layers,
    ...patch,
  });
}
