import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '../../components/ui/primitives';

export interface DragHandleProps {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  axis: 'x' | 'y';
  /** Absolute position/size inside the overlay, in CSS px. */
  style: CSSProperties;
  variant: 'energy-line' | 'plateau' | 'knob' | 'edge-tab';
  /** Maps a pointer position (relative to the overlay) to a parameter value. */
  toValue: (px: number) => number;
  onValue: (v: number) => void;
  onNudge: (steps: number) => void;
  onDragChange: (dragging: boolean) => void;
  decimals: number;
}

/**
 * A plot handle that behaves as a slider: pointer drag on the plot, arrow keys (Shift = ×10),
 * ARIA slider semantics mirroring the matching control.
 */
export function DragHandle(p: DragHandleProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const local = (e: PointerEvent) => {
    const r = ref.current?.offsetParent?.getBoundingClientRect();
    if (!r) return 0;
    return p.axis === 'y' ? e.clientY - r.top : e.clientX - r.left;
  };
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus();
    p.onDragChange(true);
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    p.onValue(p.toValue(local(e)));
  };
  const up = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    p.onDragChange(false);
  };
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    const big = e.shiftKey ? 10 : 1;
    const inc = p.axis === 'y' ? ['ArrowUp', 'ArrowRight'] : ['ArrowRight', 'ArrowUp'];
    const dec = p.axis === 'y' ? ['ArrowDown', 'ArrowLeft'] : ['ArrowLeft', 'ArrowDown'];
    if (inc.includes(e.key)) p.onNudge(big);
    else if (dec.includes(e.key)) p.onNudge(-big);
    else return;
    e.preventDefault();
  };
  const unitWord = p.unit === 'eV' ? 'electron-volts' : p.unit === 'nm' ? 'nanometres' : p.unit;
  const text = `${p.value.toFixed(p.decimals)} ${p.unit}`;
  return (
    <button
      ref={ref}
      type="button"
      role="slider"
      aria-label={`${p.label} (drag on plot)`}
      aria-valuemin={p.min}
      aria-valuemax={p.max}
      aria-valuenow={p.value}
      aria-valuetext={`${p.value.toFixed(p.decimals)} ${unitWord}`}
      aria-orientation={p.axis === 'y' ? 'vertical' : 'horizontal'}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
      style={p.style}
      className={cn(
        'group pointer-events-auto absolute touch-none select-none border-0 bg-transparent p-0 outline-none',
        p.axis === 'y' ? 'cursor-ns-resize' : 'cursor-ew-resize',
      )}
    >
      {p.variant === 'energy-line' ? (
        <>
          <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-energy opacity-0 shadow-[0_0_10px_var(--qt-energy)] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-active:opacity-100" />
          <span className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-qt border border-energy/70 bg-bg/90 px-1.5 py-[1px] text-[11px] text-energy group-focus-visible:ring-2 group-focus-visible:ring-psi-re">
            E {text}
          </span>
        </>
      ) : p.variant === 'plateau' ? (
        <>
          <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-muted/0 transition-colors group-hover:bg-muted group-focus-visible:bg-psi-re" />
          <span className="absolute left-1/2 top-1/2 h-2.5 w-6 -translate-x-1/2 -translate-y-1/2 rounded-[2px] border border-muted bg-pane group-focus-visible:border-psi-re" />
          <span className="absolute bottom-full left-1/2 mb-0.5 -translate-x-1/2 whitespace-nowrap rounded-qt bg-bg/90 px-1 text-[10px] text-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 group-active:opacity-100">
            {p.label} {text}
          </span>
        </>
      ) : p.variant === 'knob' ? (
        <>
          <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-muted bg-pane group-hover:border-fg group-focus-visible:border-psi-re" />
          <span className="absolute bottom-full left-1/2 mb-0.5 -translate-x-1/2 whitespace-nowrap rounded-qt bg-bg/90 px-1 text-[10px] text-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 group-active:opacity-100">
            {p.label} {text}
          </span>
        </>
      ) : (
        <>
          <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-muted/0 group-hover:bg-muted/60 group-focus-visible:bg-psi-re/70" />
          <span className="absolute bottom-0 left-1/2 flex h-4 -translate-x-1/2 items-center rounded-t-[3px] border border-b-0 border-muted bg-pane px-1 text-[9px] text-muted group-hover:text-fg group-focus-visible:border-psi-re">
            ⟷
          </span>
          <span className="absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-qt bg-bg/90 px-1 text-[10px] text-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 group-active:opacity-100">
            {p.label} {text}
          </span>
        </>
      )}
    </button>
  );
}
