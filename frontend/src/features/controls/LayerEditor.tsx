import { Plus, Trash2 } from 'lucide-react';
import { LAYER_V, LAYER_W, MAX_LAYERS } from '../../domain';
import { ParamSlider } from '../../components/ui/Slider';
import { useLab } from '../../state/store';

/** Piecewise-constant potential editor for the custom preset: up to six slabs, each with a width and a height. */
export function LayerEditor() {
  const layers = useLab((s) => s.layers);
  const setLayer = useLab((s) => s.setLayer);
  const addLayer = useLab((s) => s.addLayer);
  const removeLayer = useLab((s) => s.removeLayer);
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
      <legend className="qt-label mb-1 flex w-full items-center justify-between p-0">
        <span>
          layers ({layers.length}/{MAX_LAYERS}) · left → right
        </span>
        <button
          type="button"
          onClick={addLayer}
          disabled={layers.length >= MAX_LAYERS}
          className="inline-flex h-6 items-center gap-1 rounded-qt border border-line px-2 text-[11px] normal-case tracking-normal text-muted hover:text-fg disabled:opacity-40"
        >
          <Plus size={12} aria-hidden /> add layer
        </button>
      </legend>
      <ol className="m-0 grid list-none gap-x-6 gap-y-2 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {layers.map((l, i) => (
          <li key={i} className="flex min-w-0 flex-col gap-1 rounded-qt border border-line p-2">
            <div className="flex items-center justify-between">
              <span className="qt-label">layer {i + 1}</span>
              <button
                type="button"
                aria-label={`Remove layer ${i + 1}`}
                disabled={layers.length <= 1}
                onClick={() => removeLayer(i)}
                className="inline-flex h-5 w-5 items-center justify-center rounded-qt text-dim hover:text-fail disabled:opacity-30"
              >
                <Trash2 size={12} aria-hidden />
              </button>
            </div>
            <ParamSlider
              id={`layer-${i}-v`}
              label="height"
              unit="eV"
              value={l.v}
              min={LAYER_V.min}
              max={LAYER_V.max}
              step={LAYER_V.step}
              accent="potential"
              onChange={(v) => setLayer(i, { v })}
            />
            <ParamSlider
              id={`layer-${i}-w`}
              label="width"
              unit="nm"
              value={l.w}
              min={LAYER_W.min}
              max={LAYER_W.max}
              step={LAYER_W.step}
              onChange={(w) => setLayer(i, { w })}
            />
          </li>
        ))}
      </ol>
    </fieldset>
  );
}
