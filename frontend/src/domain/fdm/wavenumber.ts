import type { WaveNumber } from '../types';
import { HBAR2_OVER_2ME } from '../units';

/**
 * Wavenumber of a plane wave that solves the *discrete* equation exactly in a flat lead:
 *   cos(q h) = 1 − (E − V) h² m / (2 C)
 * Using this q (not the continuum k) at the open boundaries means the boundary rows add no
 * spurious reflection, so T + R = 1 up to rounding. When E ≤ V the lead is evanescent and
 * q is the decay constant κ with cosh(κ h) = 1 + (V − E) h² m / (2 C).
 */
export function discreteWavenumber(energy_ev: number, v_lead_ev: number, h: number, mass: number): WaveNumber {
  const s = ((energy_ev - v_lead_ev) * h * h * mass) / (2 * HBAR2_OVER_2ME);
  if (s > 0) {
    const c = 1 - s;
    // c < −1 only if k·h > 2, which makeGrid rules out; clamp for safety.
    return { q: Math.acos(Math.max(-1, c)) / h, propagating: true };
  }
  return { q: Math.acosh(1 - s) / h, propagating: false };
}
