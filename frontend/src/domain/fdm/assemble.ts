import { complexArray } from '../complex';
import type { Grid, Potential, SimulationParams, TriSystem } from '../types';
import { HBAR2_OVER_2ME } from '../units';
import { discreteWavenumber } from './wavenumber';

/**
 * Finite-difference scattering system for −α ψ'' + V ψ = E ψ, α = C / m.
 *
 * Interior row j (divide by −α/h²):   ψ_{j−1} + b_j ψ_j + ψ_{j+1} = 0,   b_j = −2 − (V_j − E) h² / α
 *
 * Left boundary (incident amplitude 1, phase origin at node 0). In the lead
 *   ψ_j = e^{i q j h} + r e^{−i q j h}  ⇒  ghost ψ_{−1} = e^{i q h} ψ_0 − 2i sin(q h)
 *   row 0:  (b_0 + e^{i q_L h}) ψ_0 + ψ_1 = 2i sin(q_L h)
 *
 * Right boundary (outgoing only):  ψ_N = e^{i q_R h} ψ_{N−1}    (evanescent: e^{−κ h})
 *   row N−1:  ψ_{N−2} + (b_{N−1} + e^{i q_R h}) ψ_{N−1} = 0
 */
export function assembleSystem(g: Grid, pot: Potential, p: SimulationParams): TriSystem {
  const n = g.n_points;
  const h = g.h_nm;
  const alpha = HBAR2_OVER_2ME / p.mass_ratio;
  const e = p.energy_ev;
  const a = complexArray(n);
  const b = complexArray(n);
  const c = complexArray(n);
  const rhs = complexArray(n);
  for (let j = 0; j < n; j++) {
    a.re[j] = j > 0 ? 1 : 0;
    c.re[j] = j < n - 1 ? 1 : 0;
    b.re[j] = -2 - (((pot.v_ev[j] ?? 0) - e) * h * h) / alpha;
  }
  const qL = discreteWavenumber(e, pot.v_left_ev, h, p.mass_ratio);
  const qR = discreteWavenumber(e, pot.v_right_ev, h, p.mass_ratio);

  b.re[0] = (b.re[0] ?? 0) + Math.cos(qL.q * h);
  b.im[0] = Math.sin(qL.q * h);
  rhs.im[0] = 2 * Math.sin(qL.q * h);

  if (qR.propagating) {
    b.re[n - 1] = (b.re[n - 1] ?? 0) + Math.cos(qR.q * h);
    b.im[n - 1] = Math.sin(qR.q * h);
  } else {
    b.re[n - 1] = (b.re[n - 1] ?? 0) + Math.exp(-qR.q * h);
  }
  return { a, b, c, rhs, q_left: qL.q, q_right: qR };
}
