import { InvalidParams } from '../errors';
import { HBAR2_OVER_2ME } from '../units';

/**
 * Closed-form transmission through one rectangular barrier of height V₀ and width a.
 *   E < V₀:  T = 1 / (1 + V₀² sinh²(κa) / (4E(V₀ − E))),  κ = √(m(V₀−E)/C)
 *   E = V₀:  T = 1 / (1 + m V₀ a² / (4C))
 *   E > V₀:  T = 1 / (1 + V₀² sin²(k₂a) / (4E(E − V₀))),  k₂ = √(m(E−V₀)/C)
 * For κa > 300, sinh² would overflow, so the asymptotic form 16E(V₀−E)/V₀² · e^{−2κa} is used.
 */
export function analyticRectT(energy_ev: number, v0_ev: number, a_nm: number, mass: number): number {
  if (!(energy_ev > 0)) throw new InvalidParams('energy E must be > 0');
  if (!(a_nm > 0) || !(mass > 0) || !(v0_ev >= 0)) throw new InvalidParams('need a > 0, m > 0, V₀ ≥ 0');
  if (v0_ev === 0) return 1;
  const C = HBAR2_OVER_2ME;
  const d = v0_ev - energy_ev;
  if (Math.abs(d) <= 1e-9 * v0_ev) return 1 / (1 + (mass * v0_ev * a_nm * a_nm) / (4 * C));
  if (d > 0) {
    const ka = Math.sqrt((mass * d) / C) * a_nm;
    if (ka > 300) return ((16 * energy_ev * d) / (v0_ev * v0_ev)) * Math.exp(-2 * ka);
    const s = Math.sinh(ka);
    return 1 / (1 + (v0_ev * v0_ev * s * s) / (4 * energy_ev * d));
  }
  const ka = Math.sqrt((mass * -d) / C) * a_nm;
  const s = Math.sin(ka);
  return 1 / (1 + (v0_ev * v0_ev * s * s) / (4 * energy_ev * -d));
}
