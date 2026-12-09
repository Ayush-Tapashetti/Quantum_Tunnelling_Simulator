export * from './types';
export * from './units';
export * from './errors';
export * from './presets';
export { makeGrid, gridX, GRID_DEFAULTS } from './grid';
export { buildPotential, validateParams, barrierProfile, rightLeadPotential } from './potentials';
export { discreteWavenumber } from './fdm/wavenumber';
export { assembleSystem } from './fdm/assemble';
export { thomasSolve } from './fdm/thomas';
export { extractCoefficients } from './fdm/coefficients';
export { solveFdm, runFdm, type FdmRun } from './fdm/solve';
export { analyticRectT } from './reference/analytic';
export { transferMatrix } from './reference/tmm';
export { classicalPredict } from './classical';
export { compareValidation, compareError } from './validation';
export { toPlotSeries, toPlotSeriesWithEnergy } from './plot';
export { sweepTransmission, sweepStudy, referenceT, defaultSweepRange, type SweepField, type SweepStudy } from './sweep';
export { staircaseSegments } from './potentials';
export { convergenceStudy, DEFAULT_KH, type ConvergencePoint, type ConvergenceStudy } from './convergence';
export {
  makePacketSetup,
  initialPacket,
  stepPacket,
  packetProbabilities,
  packetDensity,
  PACKET_N_MAX,
  SIGMA_K0_RANGE,
  HBAR_EV_FS,
  type PacketSetup,
  type PacketProbabilities,
} from './packet';
export { encodeShareState, decodeShareState, paramsFromShare, VIEW_KEYS, type ShareState, type ViewKey } from './share';
export { toCsv, type CsvColumn } from './export';
