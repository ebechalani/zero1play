import { useLayoutEffect } from 'react';
import { portalPage } from '../library/shelf.ts';

const spots = new Map<string, number>();

/** Coming back to a list, it stands where it was left. */
export function useSpot(name: string) {
  useLayoutEffect(() => {
    const page = portalPage();
    page.scrollTop = spots.get(name) ?? 0;
    const remember = () => void spots.set(name, page.scrollTop);
    page.addEventListener('scroll', remember, { passive: true });
    return () => page.removeEventListener('scroll', remember);
  }, [name]);
}
