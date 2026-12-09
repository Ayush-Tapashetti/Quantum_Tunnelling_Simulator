import { PRESET_KEYS, PRESETS } from '../../domain';
import { cn } from '../../components/ui/primitives';
import { useLab } from '../../state/store';

const SHORT = { rect: 'Rect', double: 'Double', tilted: 'Tilt', custom: 'Draw' } as const;

export function PresetSwitch() {
  const preset = useLab((s) => s.preset);
  const setPreset = useLab((s) => s.setPreset);
  return (
    <div role="group" aria-label="Barrier shape" className="flex items-center gap-0.5 rounded-qt border border-line p-0.5">
      {PRESET_KEYS.map((k, i) => (
        <button
          key={k}
          type="button"
          aria-pressed={preset === k}
          onClick={() => setPreset(k)}
          className={cn(
            'qt-fade h-6 whitespace-nowrap rounded-[3px] px-1.5 sm:px-2 text-[11px]',
            preset === k ? 'bg-psi-re/15 text-psi-re' : 'text-muted hover:text-fg',
          )}
        >
          <span className="text-dim">{i + 1}</span> <span className="sm:hidden">{SHORT[k]}</span>
          <span className="hidden sm:inline">{PRESETS[k].label}</span>
        </button>
      ))}
    </div>
  );
}
