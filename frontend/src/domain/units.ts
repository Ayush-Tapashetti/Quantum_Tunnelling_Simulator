/** ħ² / (2 mₑ) in eV·nm². With it, E = C·k²/m for k in nm⁻¹ and m in electron masses. */
export const HBAR2_OVER_2ME = 0.0380998;

/** Default tolerances from Step 1 hard limits. */
export const TOLERANCES = { flux: 1e-3, rel: 0.01, abs: 1e-6 } as const;

/** Reference values below this are compared with the absolute tolerance. */
export const REL_FLOOR = 1e-4;

/** Wavenumber (nm⁻¹) of a particle with kinetic energy `ke` (eV) and mass ratio `m`. */
export const waveNumber = (ke: number, m: number): number => Math.sqrt((Math.abs(ke) * m) / HBAR2_OVER_2ME);
