import katex from 'katex';
import 'katex/dist/katex.min.css';
import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useLab } from '../../state/store';
import { useLabResult } from '../../state/useLabResult';

const tex = (s: string) => ({ __html: katex.renderToString(s, { throwOnError: false, displayMode: true }) });

/** Glass-box drawer (DIFF-002): the stencil, the boundary rows and the live matrix bands. */
export default function MethodDrawer() {
  const toggle = useLab((s) => s.toggle);
  const { shown } = useLabResult();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const g = shown?.run.grid;
  const sys = shown?.run.system;
  const sol = shown?.run.solution;
  const row = (j: number) =>
    sys ? `${sys.b.re[j]?.toFixed(4)} ${(sys.b.im[j] ?? 0) >= 0 ? '+' : '−'} ${Math.abs(sys.b.im[j] ?? 0).toFixed(4)}i` : '';
  return (
    <aside
      ref={ref}
      tabIndex={-1}
      aria-label="Numerical method"
      className="fixed inset-y-0 right-0 z-30 flex w-[min(460px,100vw)] flex-col border-l border-line-strong bg-pane shadow-2xl outline-none"
    >
      <header className="flex h-10 items-center justify-between border-b border-line px-3">
        <h2 className="qt-label m-0 font-normal">method · finite differences</h2>
        <button
          type="button"
          aria-label="Close method drawer"
          onClick={() => toggle('methodOpen', false)}
          className="text-muted hover:text-fg"
        >
          <X size={14} />
        </button>
      </header>
      <div className="min-h-0 flex-1 space-y-3 overflow-auto p-3 text-[12px] leading-relaxed text-muted">
        <p className="m-0">
          Solve <span className="text-fg">−(ħ²/2m)ψ″ + Vψ = Eψ</span> on a uniform grid with an incoming plus reflected wave on the left and
          only a transmitted wave on the right.
        </p>
        <div
          className="overflow-x-auto text-fg"
          dangerouslySetInnerHTML={tex(
            '\\psi_{j-1} + b_j\\,\\psi_j + \\psi_{j+1} = 0,\\quad b_j = -2 - \\frac{(V_j - E)\\,h^2}{\\hbar^2/2m}',
          )}
        />
        <p className="m-0">
          Left row, with incident amplitude 1 and ghost node ψ₋₁ = e<sup>iq h</sup>ψ₀ − 2i sin(qh):
        </p>
        <div
          className="overflow-x-auto text-fg"
          dangerouslySetInnerHTML={tex('\\left(b_0 + e^{iq_L h}\\right)\\psi_0 + \\psi_1 = 2i\\sin(q_L h)')}
        />
        <p className="m-0">Right row, outgoing only:</p>
        <div
          className="overflow-x-auto text-fg"
          dangerouslySetInnerHTML={tex('\\psi_{N-2} + \\left(b_{N-1} + e^{iq_R h}\\right)\\psi_{N-1} = 0')}
        />
        <p className="m-0">
          q is the wavenumber of the discrete equation (cos qh = 1 − (E−V)h²m/2C), so the edges add no fake reflection. R = |ψ₀ − 1|² and T
          = (sin q<sub>R</sub>h / sin q<sub>L</sub>h)|ψ<sub>N−1</sub>|² are read at opposite ends, so T + R ≈ 1 is a real check. The
          tridiagonal system is solved by the Thomas algorithm in O(N).
        </p>
        {g && sys && sol ? (
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-qt border border-line p-2 text-[11px]">
            <dt>N</dt>
            <dd className="m-0 text-fg">{g.n_points}</dd>
            <dt>h</dt>
            <dd className="m-0 text-fg">{g.h_nm.toFixed(5)} nm</dd>
            <dt>k_max·h</dt>
            <dd className="m-0 text-fg">{(g.k_max * g.h_nm).toFixed(4)} (limit 0.1)</dd>
            <dt>q_L h</dt>
            <dd className="m-0 text-fg">{(sys.q_left * g.h_nm).toFixed(5)}</dd>
            <dt>q_R h</dt>
            <dd className="m-0 text-fg">
              {(sys.q_right.q * g.h_nm).toFixed(5)}
              {sys.q_right.propagating ? '' : ' (decay)'}
            </dd>
            <dt>row 0 diag</dt>
            <dd className="m-0 text-fg">{row(0)}</dd>
            <dt>row 1 diag</dt>
            <dd className="m-0 text-fg">{row(1)}</dd>
            <dt>row N−1 diag</dt>
            <dd className="m-0 text-fg">{row(g.n_points - 1)}</dd>
            <dt>off-diagonals</dt>
            <dd className="m-0 text-fg">1 · 1</dd>
            <dt>min |pivot|</dt>
            <dd className="m-0 text-fg">{sol.min_pivot_abs.toFixed(4)}</dd>
            <dt>solve time</dt>
            <dd className="m-0 text-fg">{sol.solve_ms.toFixed(3)} ms</dd>
          </dl>
        ) : null}
      </div>
    </aside>
  );
}
