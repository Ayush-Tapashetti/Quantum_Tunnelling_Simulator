import { InvalidParams } from '../errors';
import type { Segment } from '../types';
import { HBAR2_OVER_2ME } from '../units';

interface C {
  re: number;
  im: number;
}
const c = (re: number, im = 0): C => ({ re, im });
const add = (x: C, y: C): C => c(x.re + y.re, x.im + y.im);
const sub = (x: C, y: C): C => c(x.re - y.re, x.im - y.im);
const mul = (x: C, y: C): C => c(x.re * y.re - x.im * y.im, x.re * y.im + x.im * y.re);
const div = (x: C, y: C): C => {
  const d = y.re * y.re + y.im * y.im;
  return c((x.re * y.re + x.im * y.im) / d, (x.im * y.re - x.re * y.im) / d);
};
const abs2 = (x: C): number => x.re * x.re + x.im * x.im;

/**
 * Continuum transfer-matrix reference for a piecewise-constant potential (independent of the FDM code).
 *
 * Starts on the right with the outgoing wave ψ = e^{i k_R x} (t = 1) and carries (ψ, ψ') leftwards
 * through each flat segment exactly:
 *   ψ(x₀)  = ψ(x₁) cos(kL) − ψ'(x₁) sin(kL)/k
 *   ψ'(x₀) = ψ(x₁) k sin(kL) + ψ'(x₁) cos(kL)
 * (cosh/sinh with κ inside barriers). On the left, ψ = A e^{ik_L x} + B e^{−ik_L x} gives
 * A, B, and then T = (k_R/k_L)/|A|², R = |B/A|².
 * The (ψ, ψ') pair is rescaled as it grows and the log-scale is tracked, so thick barriers
 * cannot overflow.
 */
export function transferMatrix(
  segments: readonly Segment[],
  energy_ev: number,
  v_left: number,
  v_right: number,
  mass: number,
): { T: number; R: number } {
  if (!(energy_ev > v_left) || !(mass > 0)) throw new InvalidParams('need E above the left lead and m > 0');
  if (energy_ev <= v_right) return { T: 0, R: 1 };
  const kOf = (v: number): number => Math.sqrt((mass * Math.abs(energy_ev - v)) / HBAR2_OVER_2ME);
  const kL = kOf(v_left);
  const kR = kOf(v_right);
  const ordered = [...segments].sort((s, t) => s.x0 - t.x0);

  // right edge of the barrier region: ψ = 1, ψ' = i k_R (phase origin at that edge)
  let psi = c(1);
  let dpsi = c(0, kR);
  let logScale = 0;

  for (let i = ordered.length - 1; i >= 0; i--) {
    const s = ordered[i];
    if (!s) continue;
    const L = s.x1 - s.x0;
    if (L <= 0) continue;
    const v = 0.5 * (s.v0 + s.v1);
    const ke = energy_ev - v;
    const k = kOf(v);
    let nPsi: C;
    let nD: C;
    if (k * L < 1e-12) {
      nPsi = sub(psi, mul(dpsi, c(L)));
      nD = dpsi;
    } else if (ke > 0) {
      const cs = Math.cos(k * L);
      const sn = Math.sin(k * L);
      nPsi = sub(mul(psi, c(cs)), mul(dpsi, c(sn / k)));
      nD = add(mul(psi, c(k * sn)), mul(dpsi, c(cs)));
    } else {
      // going left through a barrier: ψ(x₀) = ψ cosh(κL) − ψ' sinh(κL)/κ, ψ'(x₀) = −ψ κ sinh(κL) + ψ' cosh(κL)
      const ch = Math.cosh(Math.min(k * L, 700));
      const sh = Math.sinh(Math.min(k * L, 700));
      nPsi = sub(mul(psi, c(ch)), mul(dpsi, c(sh / k)));
      nD = add(mul(psi, c(-k * sh)), mul(dpsi, c(ch)));
    }
    const scale = Math.max(Math.sqrt(abs2(nPsi)), Math.sqrt(abs2(nD)) / Math.max(k, 1));
    if (scale > 1e100) {
      nPsi = c(nPsi.re / scale, nPsi.im / scale);
      nD = c(nD.re / scale, nD.im / scale);
      logScale += Math.log(scale);
    }
    psi = nPsi;
    dpsi = nD;
  }

  // left lead at the left edge: A = (ψ + ψ'/(ik_L))/2, B = (ψ − ψ'/(ik_L))/2
  const dOverIk = div(dpsi, c(0, kL));
  const A = mul(add(psi, dOverIk), c(0.5));
  const B = mul(sub(psi, dOverIk), c(0.5));
  const T = ((kR / kL) * Math.exp(-2 * logScale)) / abs2(A);
  const R = abs2(B) / abs2(A);
  return { T, R };
}
