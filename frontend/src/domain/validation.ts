import type { Solution, Tolerances, ValidationResult, ValidationStatus } from './types';
import { REL_FLOOR } from './units';

/** Relative error when the reference is ≥ 1e-4, absolute error below that. */
export function compareError(value: number, ref: number): number {
  const d = Math.abs(value - ref);
  return Math.abs(ref) >= REL_FLOOR ? d / Math.abs(ref) : d;
}

/** Error divided by its allowed limit (≤ 1 means within tolerance). */
function usage(err: number, ref: number, tol: Tolerances): number {
  return err / (Math.abs(ref) >= REL_FLOOR ? tol.rel : tol.abs);
}

/**
 * fail: |T+R−1| ≥ flux tolerance, or any reference error over its limit.
 * warn: within limits but using more than half of a limit.
 * pass: otherwise.
 */
export function compareValidation(
  sol: Solution,
  refs: { analytic_t?: number; tmm: { T: number; R: number }; reference_kind?: 'exact' | 'staircase' },
  tol: Tolerances,
): ValidationResult {
  const errTmm = compareError(sol.transmission, refs.tmm.T);
  const errAn = refs.analytic_t === undefined ? null : compareError(sol.transmission, refs.analytic_t);
  const uses = [usage(errTmm, refs.tmm.T, tol), sol.flux_error / tol.flux];
  if (errAn !== null && refs.analytic_t !== undefined) uses.push(usage(errAn, refs.analytic_t, tol));
  const worst = Math.max(...uses.map((u) => (Number.isFinite(u) ? u : Infinity)));
  const status: ValidationStatus = worst >= 1 ? 'fail' : worst > 0.5 ? 'warn' : 'pass';
  return {
    key: sol.key,
    params_key: sol.params_key,
    fdm_t: sol.transmission,
    fdm_r: sol.reflection,
    analytic_t: refs.analytic_t ?? null,
    tmm_t: refs.tmm.T,
    tmm_r: refs.tmm.R,
    err_vs_analytic: errAn,
    err_vs_tmm: errTmm,
    flux_error: sol.flux_error,
    status,
    reference_kind: refs.reference_kind ?? 'exact',
    tolerances: tol,
  };
}
