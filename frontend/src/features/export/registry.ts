/** The active view registers how to turn what it shows into CSV; the export button calls it. */
type Provider = { filename: string; build: () => string };
let current: Provider | null = null;

export const setCsvProvider = (p: Provider | null): void => {
  current = p;
};
export const getCsvProvider = (): Provider | null => current;

export function download(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Stacks every plot canvas inside #stage onto one PNG with the page background and a caption. */
export function exportStagePng(filename: string, caption: string): boolean {
  const root = document.querySelector('[aria-labelledby="stage-title"]');
  const canvases = Array.from(root?.querySelectorAll<HTMLCanvasElement>('canvas') ?? []);
  if (canvases.length === 0) return false;
  const cs = getComputedStyle(document.documentElement);
  const bg = cs.getPropertyValue('--qt-bg').trim() || '#0b1116';
  const fg = cs.getPropertyValue('--qt-text').trim() || '#e2e8f0';
  const pad = 24;
  const cap = 28;
  const w = Math.max(...canvases.map((c) => c.width));
  const h = canvases.reduce((s, c) => s + c.height, 0);
  const out = document.createElement('canvas');
  out.width = w + pad * 2;
  out.height = h + pad * 2 + cap;
  const ctx = out.getContext('2d');
  if (!ctx) return false;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.fillStyle = fg;
  ctx.font = '14px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(caption, pad, pad + 4);
  let y = pad + cap;
  for (const c of canvases) {
    ctx.drawImage(c, pad, y);
    y += c.height;
  }
  out.toBlob((b) => {
    if (b) download(filename, b);
  }, 'image/png');
  return true;
}
