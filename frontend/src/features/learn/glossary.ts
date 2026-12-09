export interface Term {
  readonly term: string;
  readonly def: string;
}

export const GLOSSARY: readonly Term[] = [
  {
    term: 'Wavefunction ψ(x)',
    def: 'A complex-valued function whose squared magnitude |ψ|² is the probability density of finding the particle at x.',
  },
  { term: 'Born rule', def: 'The probability of finding the particle in a region is the integral of |ψ|² over it.' },
  {
    term: 'Schrödinger equation (TISE)',
    def: 'For a fixed energy E: −(ħ²/2m) ψ″ + V ψ = E ψ. It fixes the shape of ψ in a given potential.',
  },
  {
    term: 'Potential V(x)',
    def: 'The energy a particle would have at position x on top of its kinetic energy; a barrier is a region where V is large.',
  },
  {
    term: 'Classically forbidden region',
    def: 'Where E < V: a classical particle would need negative kinetic energy there, so it can never be found. Quantum ψ still penetrates.',
  },
  {
    term: 'Tunneling',
    def: 'Passing through a barrier whose height exceeds the particle energy, because ψ decays but does not vanish inside it.',
  },
  { term: 'Evanescent wave', def: 'The exponentially decaying solution e^(−κx) inside a barrier; it carries no net current by itself.' },
  { term: 'Decay constant κ', def: 'κ = √(m (V₀−E)/C), in nm⁻¹. Larger gaps, thicker or heavier barriers make T fall exponentially.' },
  { term: 'Wavenumber k', def: 'Spatial frequency of an oscillating solution: k = √(m E/C). Wavelength λ = 2π/k.' },
  { term: 'Transmission T', def: 'The fraction of incoming probability current that gets through to the right of the barrier.' },
  { term: 'Reflection R', def: 'The fraction of incoming probability current that bounces back. For this problem T + R = 1.' },
  { term: 'Probability current', def: 'The flow of probability, proportional to Im(ψ* ψ′). Conservation of it is why T + R = 1.' },
  { term: 'Flux check', def: 'The live readout of |T + R − 1|, which should sit at rounding level (about 1e-14 here).' },
  {
    term: 'Over-barrier reflection',
    def: 'Even when E > V₀ a wave partly reflects off the sudden change in V; classically it would never reflect.',
  },
  { term: 'Resonance', def: 'An energy at which reflections from the two barrier edges cancel and T reaches 1 (for a slab: k₂a = nπ).' },
  {
    term: 'Finite difference method (FDM)',
    def: 'Replaces ψ″ by (ψ_{j−1} − 2ψ_j + ψ_{j+1})/h² on a grid, turning the equation into a linear system.',
  },
  { term: 'Grid step h', def: 'Spacing between grid points. The app chooses h so that k·h ≤ 0.1.' },
  { term: 'k·h', def: 'Phase advance of the wave per grid step; sets the discretisation error (≈ (kh)²/24 in the wavenumber).' },
  {
    term: 'Tridiagonal system',
    def: 'A linear system where each equation involves only neighbours j−1, j, j+1, so the matrix has three non-zero diagonals.',
  },
  {
    term: 'Thomas algorithm',
    def: 'Gaussian elimination specialised to tridiagonal systems: O(N) work, one forward and one backward sweep.',
  },
  {
    term: 'Open boundary condition',
    def: 'On the left ψ = incident + reflected, on the right ψ = transmitted only, so waves leave the grid without bouncing back.',
  },
  {
    term: 'Discrete wavenumber q',
    def: 'The wavenumber that solves the discrete equation exactly in a flat region: cos(qh) = 1 − (E−V)h² m/(2C). Using it makes T + R = 1 to rounding.',
  },
  {
    term: 'Transfer matrix method (TMM)',
    def: 'Carries (ψ, ψ′) through each flat slab exactly and matches the leads; an independent reference for any piecewise-constant V.',
  },
  {
    term: 'Staircase reference',
    def: 'A sloped potential approximated by 400 thin flat steps so the transfer matrix can still be used as a check.',
  },
  {
    term: 'Convergence order',
    def: 'How fast the error shrinks with h: error ∝ h^p. This scheme has p ≈ 2, shown as a slope of 2 on the log–log plot.',
  },
  {
    term: 'Wavepacket',
    def: 'A localised superposition of plane waves (here Gaussian) that moves like a particle and can be followed in time.',
  },
  {
    term: 'Crank–Nicolson',
    def: 'An implicit, unitary, second-order time stepping scheme for iħ∂ψ/∂t = Hψ; it keeps total probability at 1.',
  },
  { term: 'Group velocity', def: 'The speed of a wavepacket: v = ħk/m.' },
  { term: 'Electron-volt (eV)', def: 'Energy unit used throughout; 1 eV = 1.602×10⁻¹⁹ J.' },
  { term: 'Electron mass mₑ', def: 'The mass unit of the app; ħ²/2mₑ = 0.0380998 eV·nm². Mass sliders and presets multiply this.' },
];
