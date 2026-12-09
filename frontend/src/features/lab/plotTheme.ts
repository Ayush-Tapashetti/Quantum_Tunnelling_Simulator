import type { PlotInstance } from '../../components/adapters/ScopePlot';
import type { Segment } from '../../domain';

/** Reads the colour tokens once so canvas drawing matches the CSS theme. */
export function tokens() {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string, fb: string) => cs.getPropertyValue(n).trim() || fb;
  return {
    text: v('--qt-muted', '#94a3b8'),
    grid: v('--qt-border', '#1c2a33'),
    psiRe: v('--qt-psi-re', '#22d3ee'),
    psiIm: v('--qt-psi-im', '#a78bfa'),
    prob: v('--qt-prob', '#34d399'),
    potential: v('--qt-potential', '#64748b'),
    energy: v('--qt-energy', '#fbbf24'),
    font: '10px "JetBrains Mono", ui-monospace, monospace',
  };
}

export function axisStyle(t: ReturnType<typeof tokens>) {
  return {
    stroke: t.text,
    font: t.font,
    labelFont: t.font,
    grid: { stroke: t.grid, width: 1 },
    ticks: { stroke: t.grid, width: 1, size: 4 },
  };
}

/** Shades the barrier region behind the series. */
export function shadeBarrier(getProfile: () => readonly Segment[], color: string) {
  return (u: PlotInstance) => {
    const prof = getProfile();
    if (!prof.length) return;
    const { ctx } = u;
    const { top, height } = u.bbox;
    ctx.save();
    ctx.fillStyle = color;
    for (const s of prof) {
      if (s.v0 === 0 && s.v1 === 0) continue;
      const x0 = u.valToPos(s.x0, 'x', true);
      const x1 = u.valToPos(s.x1, 'x', true);
      ctx.fillRect(x0, top, x1 - x0, height);
    }
    ctx.restore();
  };
}

export const withAlpha = (hex: string, a: number) => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

/** Draws a dashed vertical line at x (the current E or a). */
export function drawVLine(u: PlotInstance, x: number | null, color: string) {
  if (x === null) return;
  const px = u.valToPos(x, 'x', true);
  const { ctx } = u;
  const { top, height, left, width } = u.bbox;
  if (px < left || px > left + width) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(px, top);
  ctx.lineTo(px, top + height);
  ctx.stroke();
  ctx.restore();
}
