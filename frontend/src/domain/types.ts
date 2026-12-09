/** Domain types (docs/pipeline/domain.json). Units: eV, nm, m_e. All values immutable. */

export type PresetKey = 'rect' | 'double' | 'tilted' | 'custom';

/** One flat slab of a user-drawn barrier: width (nm) and height (eV). */
export interface Layer {
  readonly w: number;
  readonly v: number;
}

export interface ParamSpec {
  readonly name: ParamName;
  readonly label: string;
  readonly unit: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly default: number;
}

export type ParamName = 'energy_ev' | 'barrier_height_ev' | 'barrier_width_nm' | 'well_width_nm' | 'bias_ev';

export interface BarrierPreset {
  readonly key: PresetKey;
  readonly label: string;
  readonly param_schema: readonly ParamSpec[];
  readonly has_analytic: boolean;
  readonly piecewise_constant: boolean;
}

export interface SimulationParams {
  readonly key: string;
  readonly preset_key: PresetKey;
  readonly energy_ev: number;
  readonly barrier_height_ev: number;
  readonly barrier_width_nm: number;
  readonly well_width_nm: number | null;
  readonly bias_ev: number | null;
  readonly mass_ratio: number;
  readonly lead_padding_nm: number;
  /** Slabs for the 'custom' preset (empty for the others). */
  readonly layers: readonly Layer[];
}

export interface Grid {
  readonly key: string;
  readonly params_key: string;
  readonly x_min_nm: number;
  readonly x_max_nm: number;
  readonly n_points: number;
  readonly h_nm: number;
  readonly points_per_wavelength: number;
  readonly k_max: number;
}

/** Linear piece of V(x) on [x0, x1]: V goes from v0 to v1. Flat pieces have v0 === v1. */
export interface Segment {
  readonly x0: number;
  readonly x1: number;
  readonly v0: number;
  readonly v1: number;
}

export interface Potential {
  readonly key: string;
  readonly params_key: string;
  /** Cell-averaged V at every grid node. */
  readonly v_ev: Float64Array;
  readonly v_left_ev: number;
  readonly v_right_ev: number;
  readonly v_max_ev: number;
  /** Exact profile of the barrier region (between the leads). */
  readonly profile: readonly Segment[];
  /** Piecewise-constant description for the transfer-matrix reference (staircase for tilted). */
  readonly segments: readonly Segment[];
}

export interface Complex {
  readonly re: number;
  readonly im: number;
}

/** Split-storage complex array. */
export interface ComplexArray {
  readonly re: Float64Array;
  readonly im: Float64Array;
}

/** a_j ψ_{j-1} + b_j ψ_j + c_j ψ_{j+1} = rhs_j  (a_0 and c_{N-1} unused). */
export interface TriSystem {
  readonly a: ComplexArray;
  readonly b: ComplexArray;
  readonly c: ComplexArray;
  readonly rhs: ComplexArray;
  readonly q_left: number;
  readonly q_right: WaveNumber;
}

export interface WaveNumber {
  /** Real wavenumber q (propagating) or decay constant κ (evanescent), in nm⁻¹. */
  readonly q: number;
  readonly propagating: boolean;
}

export interface Solution {
  readonly key: string;
  readonly params_key: string;
  readonly psi_re: Float64Array;
  readonly psi_im: Float64Array;
  readonly prob_density: Float64Array;
  readonly r_re: number;
  readonly r_im: number;
  readonly t_re: number;
  readonly t_im: number;
  readonly transmission: number;
  readonly reflection: number;
  readonly flux_error: number;
  readonly solve_ms: number;
  readonly min_pivot_abs: number;
}

export interface PlotSeries {
  readonly key: string;
  readonly solution_key: string;
  readonly x: Float64Array;
  readonly psi_re: Float64Array;
  readonly psi_im: Float64Array;
  readonly prob_density: Float64Array;
  readonly v: Float64Array;
  readonly energy_line_ev: number;
}

export type Regime = 'tunneling' | 'over_barrier' | 'no_channel';

export interface ClassicalPrediction {
  readonly key: string;
  readonly params_key: string;
  readonly transmission: number;
  readonly reflection: number;
  readonly regime: Regime;
}

export interface Tolerances {
  readonly flux: number;
  readonly rel: number;
  readonly abs: number;
}

export type ValidationStatus = 'pass' | 'warn' | 'fail';

export interface ValidationResult {
  readonly key: string;
  readonly params_key: string;
  readonly fdm_t: number;
  readonly fdm_r: number;
  readonly analytic_t: number | null;
  readonly tmm_t: number;
  readonly tmm_r: number;
  readonly err_vs_analytic: number | null;
  readonly err_vs_tmm: number;
  readonly flux_error: number;
  readonly status: ValidationStatus;
  readonly reference_kind: 'exact' | 'staircase';
  readonly tolerances: Tolerances;
}
