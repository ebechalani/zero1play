import { useSyncExternalStore } from 'react';

const subscribe = (tell: () => void) => {
  window.addEventListener('resize', tell);
  return () => window.removeEventListener('resize', tell);
};

/** In `rem`. Larger letters need more room, so the same window is narrower for them. */
function widthOfWindow(): number {
  const scale = Number(document.documentElement.style.getPropertyValue('--z1-text-scale')) || 1;
  return window.innerWidth / (16 * scale);
}

/** `wide` has three columns, `medium` two, and on a phone everything stands below each other. */
export function useRoom(): 'wide' | 'medium' | 'narrow' {
  return useSyncExternalStore(subscribe, () => {
    const width = widthOfWindow();
    return width >= 77 ? 'wide' : width >= 48 ? 'medium' : 'narrow';
  });
}
