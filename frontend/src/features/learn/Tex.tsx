import katex from 'katex';
import 'katex/dist/katex.min.css';

/** KaTeX typesetting, bundled (no CDN), so equations render offline. */
export function Tex({ children, block = false }: { children: string; block?: boolean }) {
  const html = katex.renderToString(children, { throwOnError: false, displayMode: block });
  return block ? (
    <div className="my-3 overflow-x-auto text-fg" dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <span dangerouslySetInnerHTML={{ __html: html }} />
  );
}
