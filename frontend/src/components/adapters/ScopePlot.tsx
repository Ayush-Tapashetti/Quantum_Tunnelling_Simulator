/**
 * Adapter over uPlot (MIT, https://github.com/leeoniya/uPlot): creates the chart once, resizes
 * it with its container, and pushes new data in place with setData (no rebuild per frame).
 * Pages import this adapter, never uplot directly.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import uPlot from 'uplot';

export type PlotInstance = uPlot;
export type PlotOptions = Omit<uPlot.Options, 'width' | 'height'>;
export type PlotData = uPlot.AlignedData;

export interface ScopePlotProps {
  /** Built once per `optionsKey`; change the key to rebuild the chart. */
  options: PlotOptions;
  optionsKey: string;
  data: PlotData;
  /** Called after every redraw (and resize) with the live instance. */
  onDraw?: (u: uPlot) => void;
  label: string;
  className?: string;
  /** Overlay content positioned over the plotting area (handles). */
  children?: ReactNode;
  overlayRef?: React.RefObject<HTMLDivElement | null>;
}

export function ScopePlot({ options, optionsKey, data, onDraw, label, className, children, overlayRef }: ScopePlotProps) {
  const host = useRef<HTMLDivElement>(null);
  const plot = useRef<uPlot | null>(null);
  const onDrawRef = useRef(onDraw);
  const dataRef = useRef(data);
  const optsRef = useRef(options);

  useEffect(() => {
    onDrawRef.current = onDraw;
    dataRef.current = data;
    optsRef.current = options;
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const o = optsRef.current;
    const u = new uPlot(
      {
        ...o,
        width: Math.max(50, rect.width),
        height: Math.max(50, rect.height),
        hooks: { ...o.hooks, draw: [...(o.hooks?.draw ?? []), (pu: uPlot) => onDrawRef.current?.(pu)] },
      },
      dataRef.current,
      el,
    );
    plot.current = u;
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) u.setSize({ width, height });
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      u.destroy();
      plot.current = null;
    };
  }, [optionsKey]);

  useEffect(() => {
    plot.current?.setData(data);
  }, [data]);

  return (
    <figure className={className ?? 'relative m-0 h-full w-full'} aria-label={label}>
      <div ref={host} className="absolute inset-0" />
      <div ref={overlayRef} className="pointer-events-none absolute inset-0">
        {children}
      </div>
    </figure>
  );
}

export const stepped = uPlot.paths.stepped ? uPlot.paths.stepped({ align: 1 }) : undefined;
export const linear = uPlot.paths.linear ? uPlot.paths.linear() : undefined;
