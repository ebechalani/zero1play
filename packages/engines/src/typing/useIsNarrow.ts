import { useSyncExternalStore } from 'react';

/** A phone that stands upright. Ten keys side by side are too small there for the youngest. */
const NARROW = '(max-width: 520px)';

function watch(onChange: () => void) {
  const query = matchMedia(NARROW);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

export const useIsNarrow = () => useSyncExternalStore(watch, () => matchMedia(NARROW).matches);
