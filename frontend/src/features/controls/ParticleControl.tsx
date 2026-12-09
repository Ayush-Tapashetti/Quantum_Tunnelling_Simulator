import { MASS_RANGE, PARTICLES } from '../../domain';
import { cn } from '../../components/ui/primitives';
import { ParamSlider } from '../../components/ui/Slider';
import { useLab } from '../../state/store';

const LO = Math.log10(MASS_RANGE.min);
const HI = Math.log10(MASS_RANGE.max);

const fmtMass = (m: number): string => (m >= 100 ? m.toFixed(0) : m >= 10 ? m.toFixed(1) : m.toFixed(2));

/** Particle presets plus a log-scale mass slider (mass in electron masses). */
export function ParticleControl() {
  const mass = useLab((s) => s.mass);
  const setMass = useLab((s) => s.setMass);
  const active = PARTICLES.find((p) => Math.abs(p.mass - mass) / p.mass < 1e-3)?.key;
  return (
    <div className="flex flex-col gap-1.5">
      <div role="group" aria-label="Particle" className="flex flex-wrap items-center gap-1">
        <span className="qt-label mr-1">particle</span>
        {PARTICLES.map((p) => (
          <button
            key={p.key}
            type="button"
            aria-pressed={active === p.key}
            onClick={() => setMass(p.mass)}
            className={cn(
              'qt-fade h-6 rounded-qt border px-2 text-[11px]',
              active === p.key ? 'border-psi-re/60 bg-psi-re/15 text-psi-re' : 'border-line text-muted hover:text-fg',
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      <ParamSlider
        id="param-mass"
        label="Mass m"
        unit="mₑ"
        value={Math.log10(mass)}
        min={LO}
        max={HI}
        step={0.01}
        format={(v) => fmtMass(10 ** v)}
        onChange={(v) => setMass(10 ** v)}
      />
    </div>
  );
}
