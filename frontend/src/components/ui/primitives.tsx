import { clsx, type ClassValue } from 'clsx';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';

export const cn = (...v: ClassValue[]) => twMerge(clsx(v));

/** A tiling pane: 1px border, mono uppercase title bar, optional right-side actions. */
export function Pane({
  title,
  actions,
  children,
  className,
  bodyClassName,
  id,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  return (
    <section
      aria-labelledby={id ? `${id}-title` : undefined}
      className={cn('flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-qt border border-line bg-pane', className)}
    >
      <header className="flex h-7 shrink-0 items-center justify-between border-b border-line px-2">
        <h2 id={id ? `${id}-title` : undefined} className="qt-label m-0 font-normal">
          <span className="text-dim">▍</span>
          {title}
        </h2>
        {actions ? <div className="flex items-center gap-1">{actions}</div> : null}
      </header>
      <div className={cn('min-h-0 flex-1 overflow-auto', bodyClassName)}>{children}</div>
    </section>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-[3px] border border-line-strong bg-pane-2 px-1 text-[10px] leading-4 text-muted">{children}</kbd>;
}

export function IconButton({
  label,
  shortcut,
  onClick,
  pressed,
  children,
}: {
  label: string;
  shortcut?: string;
  onClick: () => void;
  pressed?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={shortcut ? `${label} (${shortcut})` : label}
      onClick={onClick}
      className={cn(
        'qt-fade inline-flex h-6 items-center gap-1 rounded-qt border px-1.5 text-[11px] text-muted hover:border-line-strong hover:text-fg',
        pressed ? 'border-psi-re/60 text-psi-re' : 'border-transparent',
      )}
    >
      {children}
      {shortcut ? <span className="hidden text-dim md:inline">{shortcut}</span> : null}
    </button>
  );
}

/** Inline terminal-style error line. */
export function ErrorState({ code, message, onRetry }: { code: string; message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-qt border border-fail/40 bg-fail/5 px-2 py-1.5 text-[12px] text-fail">
      <span className="font-semibold">ERR {code}</span>: {message}
      {onRetry ? (
        <button type="button" onClick={onRetry} className="ml-2 underline decoration-dotted hover:text-fg">
          reset preset
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="p-3 text-[12px] text-dim">{children}</p>;
}

interface BoundaryState {
  error: Error | null;
}

/** Top-level error boundary in the product's voice. */
export class ErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  override state: BoundaryState = { error: null };
  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }
  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('qts crashed', error, info.componentStack);
  }
  override render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="grid h-full place-items-center p-6">
        <div className="max-w-lg rounded-qt border border-fail/40 bg-pane p-4">
          <p className="qt-label">kernel panic</p>
          <p className="mt-2 text-fail">{this.state.error.message}</p>
          <a href="/" className="mt-3 inline-block text-psi-re underline">
            reload the lab
          </a>
        </div>
      </main>
    );
  }
}
