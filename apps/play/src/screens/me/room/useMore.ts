import { useEffect, useState, type RefObject } from 'react';
import { follow } from './units.ts';

/** Whether there is more to see at the sides of something that scrolls. It measures again when `content` changes. */
export function useMore(view: RefObject<HTMLElement | null>, content?: unknown) {
  const [more, setMore] = useState({ left: false, right: false });
  useEffect(() => {
    const box = view.current!;
    return follow(box, () => {
      const hidden = box.scrollWidth - box.clientWidth;
      // In Arabic, scrolling starts at the right and counts below zero.
      const passed = getComputedStyle(box).direction === 'rtl' ? hidden + box.scrollLeft : box.scrollLeft;
      const [left, right] = [passed > 8, passed < hidden - 8];
      setMore((before) => (before.left === left && before.right === right ? before : { left, right }));
    });
  }, [view, content]);
  return more;
}
