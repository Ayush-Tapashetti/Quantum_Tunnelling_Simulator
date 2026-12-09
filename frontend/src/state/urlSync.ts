import { decodeShareState, encodeShareState, type ShareState } from '../domain';
import { currentPath } from '../app/router';
import { useLab } from './store';

export function shareStateOf(s = useLab.getState()): ShareState {
  return { view: s.view, preset: s.preset, values: s.values[s.preset], mass: s.mass, layers: s.layers };
}

/** "/?p=…" link that reopens the lab exactly as it is now. */
export const labHref = (): string => `/?${encodeShareState(shareStateOf())}`;

/** Reads the query string into the store, then keeps the address bar in step with the store (replaceState, debounced). */
export function startUrlSync(): () => void {
  if (currentPath() === '/' && window.location.search) useLab.getState().hydrate(decodeShareState(window.location.search));
  let timer = 0;
  const write = () => {
    if (currentPath() !== '/') return;
    const q = `?${encodeShareState(shareStateOf())}`;
    if (q !== window.location.search) window.history.replaceState(null, '', `${window.location.pathname}${q}`);
  };
  const unsub = useLab.subscribe(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(write, 250);
  });
  const onPop = () => {
    if (currentPath() === '/') useLab.getState().hydrate(decodeShareState(window.location.search));
  };
  window.addEventListener('popstate', onPop);
  write();
  return () => {
    unsub();
    window.clearTimeout(timer);
    window.removeEventListener('popstate', onPop);
  };
}
