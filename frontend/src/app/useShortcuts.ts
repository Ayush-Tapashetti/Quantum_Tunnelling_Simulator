import { useEffect } from 'react';
import type { ParamName } from '../domain';
import { useLab } from '../state/store';

const PRESET_BY_KEY = { '1': 'rect', '2': 'double', '3': 'tilted', '4': 'custom' } as const;
const FOCUS_BY_KEY: Record<string, ParamName> = { e: 'energy_ev', h: 'barrier_height_ev', w: 'barrier_width_nm' };

const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

/** Global shortcuts from experience.json.keyboard. */
export function useShortcuts() {
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const s = useLab.getState();
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
        ev.preventDefault();
        s.toggle('paletteOpen');
        return;
      }
      if (ev.metaKey || ev.ctrlKey || ev.altKey || typing(ev.target) || s.paletteOpen) return;
      const k = ev.key.toLowerCase();
      if (k in PRESET_BY_KEY) s.setPreset(PRESET_BY_KEY[k as keyof typeof PRESET_BY_KEY]);
      else if (k in FOCUS_BY_KEY) document.getElementById(`param-${FOCUS_BY_KEY[k]}`)?.focus();
      else if (k === 'v') s.toggle('validationOpen');
      else if (k === 'm') s.toggle('methodOpen');
      else if (k === 'r') s.reset();
      else if (ev.key === '?') s.toggle('helpOpen', true);
      else if (ev.key === 'Escape') {
        if (s.methodOpen) s.toggle('methodOpen', false);
        if (s.helpOpen) s.toggle('helpOpen', false);
      } else return;
      ev.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
