import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * Where one looks in a room that is wider than the window. What is in the middle stays there when the
 * window gets another shape or the drawer opens. Returns a function that looks there again at once.
 * `start` is a part of the room's width, from 0 to 1.
 */
export function useSight(view: RefObject<HTMLElement | null>, scene: RefObject<HTMLElement | null>, start: number): () => void {
  const middle = useRef(start);
  const sizes = useRef('');
  const reached = useRef<number>(null);
  const look = useCallback(() => {
    const [frame, room] = [view.current!, scene.current!];
    sizes.current = `${frame.clientWidth} ${room.offsetWidth}`;
    frame.scrollLeft = room.offsetLeft + middle.current * room.offsetWidth - frame.clientWidth / 2;
    reached.current = frame.scrollLeft;
  }, [view, scene]);
  useLayoutEffect(() => {
    const [frame, room] = [view.current!, scene.current!];
    look();
    const notice = () => {
      // When the window gets another shape, the browser may move the room before it has its new size. Nobody wished that.
      if (sizes.current !== `${frame.clientWidth} ${room.offsetWidth}`) return;
      // Nor did anybody wish for the place where the room ends. Only what is moved from there counts.
      if (frame.scrollLeft === reached.current) return;
      reached.current = null;
      if (frame.scrollWidth > frame.clientWidth) middle.current = (frame.scrollLeft + frame.clientWidth / 2 - room.offsetLeft) / room.offsetWidth;
    };
    const observer = new ResizeObserver(look);
    observer.observe(frame);
    // It takes its new size a moment after the frame.
    observer.observe(room);
    frame.addEventListener('scroll', notice, { passive: true });
    return () => {
      observer.disconnect();
      frame.removeEventListener('scroll', notice);
    };
  }, [look, view, scene]);
  return look;
}
