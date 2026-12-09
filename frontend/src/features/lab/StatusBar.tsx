import { useOnline } from '../../components/adapters/hooks';
import { useLabResult } from '../../state/useLabResult';

export function StatusBar() {
  const { shown, outcome } = useLabResult();
  const online = useOnline();
  const g = shown?.run.grid;
  return (
    <footer className="flex h-6 shrink-0 items-center gap-3 overflow-hidden border-t border-line px-3 text-[11px] text-muted" role="status">
      {g && shown ? (
        <>
          <span>solve {shown.run.solution.solve_ms.toFixed(2)} ms</span>
          <span>N {g.n_points}</span>
          <span className="hidden sm:inline">h {g.h_nm.toFixed(4)} nm</span>
          <span className="hidden md:inline">{g.points_per_wavelength.toFixed(0)} pts/λ</span>
        </>
      ) : null}
      {outcome.status === 'error' ? <span className="text-fail">ERR {outcome.code}</span> : null}
      <span className="ml-auto">{online ? 'client-side · no network needed' : 'offline · still running locally'}</span>
    </footer>
  );
}
