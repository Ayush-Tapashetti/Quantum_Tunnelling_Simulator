import { useEffect, useRef } from 'react';
import { Kbd } from '../components/ui/primitives';
import { useLab } from '../state/store';

const ROWS: [string, string][] = [
  ['⌘K / Ctrl K', 'command palette'],
  ['1 · 2 · 3', 'rectangular · double · tilted'],
  ['E · H · W', 'focus energy · height · width'],
  ['← →  (Shift ×10)', 'nudge focused slider or plot handle'],
  ['V · M', 'validation pane · method drawer'],
  ['R', 'reset preset defaults'],
  ['drag on plot', 'amber line = E · plateau = V₀ · bottom tabs = widths'],
];

/** Native <dialog> shortcut sheet. */
export function HelpDialog() {
  const open = useLab((s) => s.helpOpen);
  const toggle = useLab((s) => s.toggle);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={() => toggle('helpOpen', false)}
      aria-labelledby="help-title"
      className="m-auto w-[min(480px,calc(100vw-32px))] rounded-qt border border-line-strong bg-pane p-0 text-fg backdrop:bg-black/60"
    >
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <h2 id="help-title" className="qt-label m-0 font-normal">
          keyboard
        </h2>
        <button type="button" onClick={() => toggle('helpOpen', false)} className="text-[11px] text-muted hover:text-fg">
          esc
        </button>
      </div>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-3 text-[12px]">
        {ROWS.map(([k, v]) => (
          <div key={k} className="contents">
            <dt>
              <Kbd>{k}</Kbd>
            </dt>
            <dd className="m-0 text-muted">{v}</dd>
          </div>
        ))}
      </dl>
    </dialog>
  );
}
