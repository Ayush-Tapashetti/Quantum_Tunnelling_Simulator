import { BookOpen, Download, Image as ImageIcon, Link as LinkIcon } from 'lucide-react';
import { useState } from 'react';
import { AppLink } from '../../components/ui/AppLink';
import { cn } from '../../components/ui/primitives';
import type { ViewKey } from '../../domain';
import { useLab } from '../../state/store';
import { labHref } from '../../state/urlSync';
import { download, exportStagePng, getCsvProvider } from '../export/registry';

const TABS: readonly { key: ViewKey; label: string }[] = [
  { key: 'lab', label: 'Lab' },
  { key: 'sweepE', label: 'T(E)' },
  { key: 'sweepA', label: 'T(a)' },
  { key: 'packet', label: 'Packet' },
  { key: 'converge', label: 'Converge' },
];

const btn =
  'qt-fade inline-flex h-6 shrink-0 items-center gap-1 rounded-qt border border-line px-2 text-[11px] text-muted hover:border-line-strong hover:text-fg';

/** View tabs plus export / share actions and the link to the Learn page. */
export function ViewBar() {
  const view = useLab((s) => s.view);
  const setView = useLab((s) => s.setView);
  const [note, setNote] = useState('');
  const flash = (t: string) => {
    setNote(t);
    window.setTimeout(() => setNote(''), 1800);
  };

  const png = () => {
    const ok = exportStagePng(`qts-${view}.png`, `qts · ${view} · ${window.location.search.slice(1)}`);
    flash(ok ? 'PNG saved' : 'nothing to export');
  };
  const csv = () => {
    const p = getCsvProvider();
    if (!p) return flash('no data yet');
    download(p.filename, new Blob([p.build()], { type: 'text/csv;charset=utf-8' }));
    flash('CSV saved');
  };
  const copy = async () => {
    const url = new URL(labHref(), window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(url);
      flash('link copied');
    } catch {
      window.prompt('Copy this link', url);
    }
  };

  return (
    <div className="flex min-h-9 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-line px-2 py-1 sm:px-3">
      <div role="tablist" aria-label="View" className="flex items-center gap-0.5 rounded-qt border border-line p-0.5">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={view === t.key}
            onClick={() => setView(t.key)}
            className={cn(
              'qt-fade h-6 whitespace-nowrap rounded-[3px] px-2 text-[11px]',
              view === t.key ? 'bg-psi-re/15 text-psi-re' : 'text-muted hover:text-fg',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="ml-auto flex items-center gap-1">
        {note ? (
          <span role="status" className="text-[11px] text-pass">
            {note}
          </span>
        ) : null}
        <button type="button" className={btn} onClick={png} aria-label="Export plot as PNG">
          <ImageIcon size={12} aria-hidden /> PNG
        </button>
        <button type="button" className={btn} onClick={csv} aria-label="Export values as CSV">
          <Download size={12} aria-hidden /> CSV
        </button>
        <button type="button" className={btn} onClick={copy} aria-label="Copy link to this exact setup">
          <LinkIcon size={12} aria-hidden /> link
        </button>
        <AppLink href="/learn" className={cn(btn, 'text-psi-re no-underline')}>
          <BookOpen size={12} aria-hidden /> Learn
        </AppLink>
      </div>
    </div>
  );
}
