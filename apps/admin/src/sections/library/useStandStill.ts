import { useEffect, type RefObject } from 'react';
import { portalPage } from './shelf.ts';

/**
 * Keeps the row in which somebody is typing where it is on the screen, whatever appears above it meanwhile: more
 * files, more rows, a message. Browsers do so only on a page that is scrolled already, and some of them never.
 */
export function useStandStill(table: RefObject<HTMLTableElement | null>) {
  useEffect(() => {
    const names = table.current!;
    const page = portalPage();
    let row: Element | null = null;
    let before = 0;
    const place = () => row!.getBoundingClientRect().top + page.scrollTop;
    const hold = ({ target }: FocusEvent) => {
      row = (target as Element).closest('tbody');
      if (!row) return;
      before = place();
      // Only a page that is long enough can be scrolled as far as it may take.
      names.parentElement!.style.minHeight = `${page.clientHeight}px`;
    };
    const observer = new ResizeObserver(() => {
      if (!row?.contains(document.activeElement)) return;
      const moved = Math.round(place() - before);
      before += moved;
      page.scrollTop += moved;
    });
    observer.observe(names);
    observer.observe(names.closest('.library')!);
    names.addEventListener('focusin', hold);
    return () => {
      observer.disconnect();
      names.removeEventListener('focusin', hold);
    };
  }, [table]);
}
