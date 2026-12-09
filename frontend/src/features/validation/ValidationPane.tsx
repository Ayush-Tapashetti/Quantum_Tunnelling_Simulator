import { Pane, cn } from '../../components/ui/primitives';
import { useLab } from '../../state/store';
import { useLabResult } from '../../state/useLabResult';

const f = (x: number | null, d = 5) => (x === null ? '—' : x >= 1e-3 || x === 0 ? x.toFixed(d) : x.toExponential(2));
const pct = (x: number | null) => (x === null ? '—' : x < 1e-6 ? '<1e-6' : x.toExponential(1));

export function ValidationPane() {
  const { shown } = useLabResult();
  const toggle = useLab((s) => s.toggle);
  if (!shown) return <Pane title="validation [V]">{null}</Pane>;
  const v = shown.validation;
  const color =
    v.status === 'pass' ? 'text-pass border-pass/50' : v.status === 'warn' ? 'text-warn border-warn/50' : 'text-fail border-fail/50';
  return (
    <Pane
      title="validation [V]"
      id="validation"
      actions={
        <span className={cn('qt-fade rounded-[3px] border px-1.5 text-[10px]', color)} data-testid="validation-status">
          {v.status.toUpperCase()}
        </span>
      }
    >
      <div className="flex flex-col gap-2 p-3 text-[12px]">
        <table className="w-full border-collapse">
          <thead>
            <tr className="qt-label text-left">
              <th className="pb-1 font-normal">solver</th>
              <th className="pb-1 font-normal">T</th>
              <th className="pb-1 font-normal">R</th>
              <th className="pb-1 text-right font-normal">err</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="text-psi-re">FDM</td>
              <td>{f(v.fdm_t)}</td>
              <td>{f(v.fdm_r)}</td>
              <td className="text-right text-dim">—</td>
            </tr>
            <tr>
              <td>exact</td>
              <td>{f(v.analytic_t)}</td>
              <td>{v.analytic_t === null ? '—' : f(1 - v.analytic_t)}</td>
              <td className="text-right">{pct(v.err_vs_analytic)}</td>
            </tr>
            <tr>
              <td>TMM{v.reference_kind === 'staircase' ? '*' : ''}</td>
              <td>{f(v.tmm_t)}</td>
              <td>{f(v.tmm_r)}</td>
              <td className="text-right">{pct(v.err_vs_tmm)}</td>
            </tr>
          </tbody>
        </table>
        <p className="m-0 flex justify-between border-t border-line pt-2">
          <span className="text-muted">|T + R − 1|</span>
          <span className={v.flux_error < v.tolerances.flux ? 'text-pass' : 'text-fail'} data-testid="flux-error">
            {v.flux_error.toExponential(1)}
          </span>
        </p>
        <p className="m-0 text-[10px] leading-relaxed text-dim">
          limits: flux {v.tolerances.flux}, rel {v.tolerances.rel * 100}% (abs {v.tolerances.abs} if ref &lt; 1e-4).
          {v.reference_kind === 'staircase'
            ? ' * staircase reference: the sloped barrier is cut into 400 flat steps.'
            : v.analytic_t === null
              ? ' No closed form for this shape: the transfer matrix is the reference.'
              : ''}
        </p>
        <button
          type="button"
          onClick={() => toggle('methodOpen', true)}
          className="self-start text-[11px] text-psi-re underline decoration-dotted"
        >
          how is this solved? [M]
        </button>
      </div>
    </Pane>
  );
}
