import { useLayoutEffect } from 'react';

/** A page, or another part of it, begins at its top, however far the one before was scrolled. On a phone the tab of the part comes into view. */
export function useFromTop(part = '') {
  useLayoutEffect(() => {
    const page = document.querySelector('.portal-page');
    if (page) page.scrollTop = 0;
    const tab = page?.querySelector('[role="tab"][aria-selected="true"]');
    const row = tab?.parentElement;
    if (tab && row) row.scrollLeft += middle(tab) - middle(row);
  }, [part]);
}

const middle = (element: Element) => {
  const { left, width } = element.getBoundingClientRect();
  return left + width / 2;
};
