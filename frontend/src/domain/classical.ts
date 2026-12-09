import type { ClassicalPrediction, Potential, SimulationParams } from './types';

/**
 * Classical particle: it crosses only if its energy exceeds the potential everywhere.
 *   E ≤ V_right  → no_channel (cannot exist on the right at all)
 *   E < V_max    → tunneling regime, classically blocked: T = 0, R = 1
 *   otherwise    → over_barrier: T = 1, R = 0
 */
export function classicalPredict(p: SimulationParams, pot: Potential): ClassicalPrediction {
  const e = p.energy_ev;
  const regime = e <= pot.v_right_ev ? 'no_channel' : e < pot.v_max_ev ? 'tunneling' : 'over_barrier';
  const transmission = regime === 'over_barrier' ? 1 : 0;
  return { key: p.key, params_key: p.key, transmission, reflection: 1 - transmission, regime };
}
