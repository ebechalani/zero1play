import { useSyncExternalStore } from 'react';

export const isReduced = () => document.documentElement.dataset.motion === 'reduced';

function watch(changed: () => void) {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  return () => observer.disconnect();
}

/** True when somebody asked for calm. The app writes its setting, or that of the device, on the document. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(watch, isReduced, () => false);
}
