import { Command } from 'cmdk';
import { PRESET_KEYS, PRESETS } from '../domain';
import { useLab } from '../state/store';

/** ⌘K palette (cmdk, MIT): presets, jump to a parameter, toggle panes, reset. */
export function CommandPalette() {
  const open = useLab((s) => s.paletteOpen);
  const toggle = useLab((s) => s.toggle);
  const preset = useLab((s) => s.preset);
  const setPreset = useLab((s) => s.setPreset);
  const reset = useLab((s) => s.reset);
  const close = () => toggle('paletteOpen', false);
  const run = (fn: () => void) => () => {
    fn();
    close();
  };
  const focusParam = (name: string) => run(() => window.setTimeout(() => document.getElementById(`param-${name}`)?.focus(), 0));

  const item =
    'flex cursor-pointer items-center justify-between rounded-qt px-2 py-1.5 text-[12px] text-muted aria-selected:bg-pane-2 aria-selected:text-fg';
  return (
    <Command.Dialog
      open={open}
      onOpenChange={(v) => toggle('paletteOpen', v)}
      label="Command palette"
      overlayClassName="fixed inset-0 z-40 bg-black/60"
      contentClassName="fixed left-1/2 top-[15%] z-50 w-[min(560px,calc(100vw-32px))] -translate-x-1/2 rounded-qt border border-line-strong bg-pane shadow-2xl"
    >
      <Command.Input
        placeholder="type a command…  (preset, energy, method…)"
        className="w-full border-b border-line bg-transparent px-3 py-2.5 text-[13px] text-fg outline-none placeholder:text-dim"
      />
      <Command.List className="max-h-[50vh] overflow-auto p-1.5">
        <Command.Empty className="px-2 py-3 text-[12px] text-dim">no match</Command.Empty>
        <Command.Group heading="preset" className="qt-label [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1">
          {PRESET_KEYS.map((k, i) => (
            <Command.Item key={k} value={`preset ${PRESETS[k].label}`} onSelect={run(() => setPreset(k))} className={item}>
              <span>
                {PRESETS[k].label} {preset === k ? <span className="text-psi-re">●</span> : null}
              </span>
              <span className="text-dim">{i + 1}</span>
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading="parameter" className="qt-label [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1">
          {PRESETS[preset].param_schema.map((s) => (
            <Command.Item key={s.name} value={`focus ${s.label} ${s.name}`} onSelect={focusParam(s.name)} className={item}>
              <span>focus {s.label}</span>
              <span className="text-dim">{s.unit}</span>
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading="view" className="qt-label [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1">
          <Command.Item value="toggle validation pane" onSelect={run(() => toggle('validationOpen'))} className={item}>
            <span>toggle validation</span>
            <span className="text-dim">V</span>
          </Command.Item>
          <Command.Item value="toggle method drawer numerics" onSelect={run(() => toggle('methodOpen'))} className={item}>
            <span>toggle method drawer</span>
            <span className="text-dim">M</span>
          </Command.Item>
          <Command.Item value="reset preset defaults" onSelect={run(reset)} className={item}>
            <span>reset preset defaults</span>
            <span className="text-dim">R</span>
          </Command.Item>
          <Command.Item value="keyboard shortcuts help" onSelect={run(() => toggle('helpOpen', true))} className={item}>
            <span>keyboard shortcuts</span>
            <span className="text-dim">?</span>
          </Command.Item>
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
