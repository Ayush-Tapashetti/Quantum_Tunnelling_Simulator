import { Pane, ErrorState } from '../../components/ui/primitives';
import { ParamSlider } from '../../components/ui/Slider';
import { PRESETS } from '../../domain';
import { useLab } from '../../state/store';
import { useLabResult } from '../../state/useLabResult';
import { LayerEditor } from './LayerEditor';
import { ParticleControl } from './ParticleControl';

const SHORTCUT: Record<string, string> = { energy_ev: 'E', barrier_height_ev: 'H', barrier_width_nm: 'W' };
const ACCENT = { energy_ev: 'energy', barrier_height_ev: 'potential' } as const;

export function ControlsPane({ bare = false }: { bare?: boolean }) {
  const preset = useLab((s) => s.preset);
  const values = useLab((s) => s.values[preset]);
  const setParam = useLab((s) => s.setParam);
  const reset = useLab((s) => s.reset);
  const { outcome, shown } = useLabResult();
  const body = (
    <div className="flex flex-col gap-3 p-3">
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {PRESETS[preset].param_schema.map((s) => (
          <ParamSlider
            key={s.name}
            id={`param-${s.name}`}
            label={s.label}
            unit={s.unit}
            value={values[s.name] ?? s.default}
            min={s.min}
            max={s.max}
            step={s.step}
            accent={s.name in ACCENT ? ACCENT[s.name as keyof typeof ACCENT] : 'psi-re'}
            {...(SHORTCUT[s.name] ? { shortcut: SHORTCUT[s.name] } : {})}
            onChange={(v) => setParam(s.name, v)}
          />
        ))}
      </div>
      {preset === 'custom' ? <LayerEditor /> : null}
      <ParticleControl />
      <p className="m-0 text-[11px] text-dim">
        {shown ? `grid N ${shown.run.grid.n_points} · h ${shown.run.grid.h_nm.toFixed(5)} nm` : ''}
      </p>
      {outcome.status === 'error' ? <ErrorState code={outcome.code} message={outcome.message} onRetry={reset} /> : null}
    </div>
  );
  return bare ? (
    body
  ) : (
    <Pane title="controls" id="controls">
      {body}
    </Pane>
  );
}
