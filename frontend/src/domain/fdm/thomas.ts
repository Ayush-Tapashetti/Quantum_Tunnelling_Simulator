import { complexArray } from '../complex';
import { SingularSystem } from '../errors';
import type { ComplexArray, TriSystem } from '../types';

export const PIVOT_EPS = 1e-14;

/**
 * Complex Thomas algorithm, O(N), no pivoting.
 *
 * Why no pivoting is safe here: with a_j = c_j = 1 and real interior b_j, the pivots follow
 * m_j = b_j − 1/m_{j−1}. The open left boundary gives Im m_0 = sin(q h) > 0, and the map
 * m ↦ b − 1/m keeps Im m > 0 (Im(−1/m) = Im m / |m|²), so no pivot can reach zero.
 * The smallest |pivot| is still reported so the UI can show it.
 */
export function thomasSolve(sys: TriSystem): { psi: ComplexArray; min_pivot_abs: number } {
  const { a, b, c, rhs } = sys;
  const n = b.re.length;
  const cpRe = new Float64Array(n);
  const cpIm = new Float64Array(n);
  const dpRe = new Float64Array(n);
  const dpIm = new Float64Array(n);
  let minPivot = Infinity;

  for (let j = 0; j < n; j++) {
    // m = b_j − a_j · c'_{j−1}
    let mRe = b.re[j] ?? 0;
    let mIm = b.im[j] ?? 0;
    let dRe = rhs.re[j] ?? 0;
    let dIm = rhs.im[j] ?? 0;
    if (j > 0) {
      const aRe = a.re[j] ?? 0;
      const aIm = a.im[j] ?? 0;
      const pRe = cpRe[j - 1] ?? 0;
      const pIm = cpIm[j - 1] ?? 0;
      mRe -= aRe * pRe - aIm * pIm;
      mIm -= aRe * pIm + aIm * pRe;
      const qRe = dpRe[j - 1] ?? 0;
      const qIm = dpIm[j - 1] ?? 0;
      dRe -= aRe * qRe - aIm * qIm;
      dIm -= aRe * qIm + aIm * qRe;
    }
    const mag2 = mRe * mRe + mIm * mIm;
    const mag = Math.sqrt(mag2);
    if (!(mag >= PIVOT_EPS)) throw new SingularSystem(`pivot ${mag.toExponential(2)} at row ${j}`);
    if (mag < minPivot) minPivot = mag;
    // 1/m
    const iRe = mRe / mag2;
    const iIm = -mIm / mag2;
    const cRe = c.re[j] ?? 0;
    const cIm = c.im[j] ?? 0;
    cpRe[j] = cRe * iRe - cIm * iIm;
    cpIm[j] = cRe * iIm + cIm * iRe;
    dpRe[j] = dRe * iRe - dIm * iIm;
    dpIm[j] = dRe * iIm + dIm * iRe;
  }

  const psi = complexArray(n);
  psi.re[n - 1] = dpRe[n - 1] ?? 0;
  psi.im[n - 1] = dpIm[n - 1] ?? 0;
  for (let j = n - 2; j >= 0; j--) {
    const xr = psi.re[j + 1] ?? 0;
    const xi = psi.im[j + 1] ?? 0;
    const pr = cpRe[j] ?? 0;
    const pi = cpIm[j] ?? 0;
    psi.re[j] = (dpRe[j] ?? 0) - (pr * xr - pi * xi);
    psi.im[j] = (dpIm[j] ?? 0) - (pr * xi + pi * xr);
  }
  return { psi, min_pivot_abs: minPivot };
}
