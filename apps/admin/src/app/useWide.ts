import { useSyncExternalStore } from 'react';

const wide = matchMedia('(width >= 68rem)');
const subscribe = (tell: () => void) => {
  wide.addEventListener('change', tell);
  return () => wide.removeEventListener('change', tell);
};
/** True when the sidebar has room beside the content. */
export const useWide = () => useSyncExternalStore(subscribe, () => wide.matches);
