import { Stage } from '../lab/Stage';
import { useLab } from '../../state/store';
import { ConvergenceView } from './ConvergenceView';
import { PacketView } from './PacketView';
import { SweepView } from './SweepView';

/** Picks the main plot area for the active view. */
export function StageSwitch() {
  const view = useLab((s) => s.view);
  switch (view) {
    case 'sweepE':
      return <SweepView key="sweepE" field="energy_ev" />;
    case 'sweepA':
      return <SweepView key="sweepA" field="barrier_width_nm" />;
    case 'packet':
      return <PacketView />;
    case 'converge':
      return <ConvergenceView />;
    default:
      return <Stage />;
  }
}
