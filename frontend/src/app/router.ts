import { useSyncExternalStore } from 'react';

const EVENT = 'qts:navigate';

/** Normalised pathname ("/" or "/learn"). */
export const currentPath = (): string => window.location.pathname.replace(/\/+$/, '') || '/';

function subscribe(cb: () => void) {
  window.addEventListener('popstate', cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener('popstate', cb);
    window.removeEventListener(EVENT, cb);
  };
}

export const usePath = (): string => useSyncExternalStore(subscribe, currentPath, () => '/');

/** History navigation without a page load. */
export function navigate(to: string): void {
  window.history.pushState(null, '', to);
  window.dispatchEvent(new Event(EVENT));
  window.scrollTo(0, 0);
}
