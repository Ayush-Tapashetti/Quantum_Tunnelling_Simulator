/**
 * Slider adapted from the shadcn/ui Slider pattern (MIT) on @radix-ui/react-slider (MIT),
 * restyled to the qts tokens. See components/vendor/vendor.lock.json.
 */
import * as RadixSlider from '@radix-ui/react-slider';
import { forwardRef } from 'react';
import { cn } from './primitives';

export interface ParamSliderProps {
  id: string;
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  accent?: 'energy' | 'potential' | 'psi-re';
  shortcut?: string;
  onChange: (v: number) => void;
  onCommit?: () => void;
  /** Custom display (log sliders): returns the number text shown next to the label. */
  format?: (v: number) => string;
}

const decimals = (step: number) => Math.max(0, -Math.floor(Math.log10(step)));

export const ParamSlider = forwardRef<HTMLSpanElement, ParamSliderProps>(function ParamSlider(
  { id, label, unit, value, min, max, step, accent = 'psi-re', shortcut, onChange, onCommit, format },
  ref,
) {
  const d = decimals(step);
  const unitWord = unit === 'eV' ? 'electron-volts' : unit === 'nm' ? 'nanometres' : unit;
  const accentCls = { energy: 'bg-energy', potential: 'bg-potential', 'psi-re': 'bg-psi-re' }[accent];
  const thumbCls = { energy: 'border-energy', potential: 'border-muted', 'psi-re': 'border-psi-re' }[accent];
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="qt-label">
          {label}
          {shortcut ? <span className="ml-1 text-dim">[{shortcut}]</span> : null}
        </label>
        <output htmlFor={id} className="text-[13px] text-fg">
          {format ? format(value) : value.toFixed(d)}
          <span className="ml-1 text-muted">{unit}</span>
        </output>
      </div>
      <RadixSlider.Root
        className="relative flex h-5 w-full touch-none items-center select-none"
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onChange(v[0] ?? value)}
        onValueCommit={() => onCommit?.()}
      >
        <RadixSlider.Track className="relative h-[3px] grow overflow-hidden rounded-full bg-line-strong">
          <RadixSlider.Range className={cn('absolute h-full', accentCls)} />
        </RadixSlider.Track>
        <RadixSlider.Thumb
          ref={ref}
          id={id}
          aria-label={label}
          aria-valuetext={`${format ? format(value) : value.toFixed(d)} ${unitWord}`}
          className={cn('block h-3.5 w-3.5 rounded-full border-2 bg-bg shadow focus-visible:outline-2', thumbCls)}
        />
      </RadixSlider.Root>
    </div>
  );
});
