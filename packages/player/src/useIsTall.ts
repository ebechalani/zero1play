import { useLayoutEffect, useState, type RefObject } from 'react';

/** True when a box is higher than wide, for example on a phone or a tablet held upright. */
export function useIsTall(ref: RefObject<HTMLElement | null>): boolean {
  const [tall, setTall] = useState(false);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setTall(element.clientHeight > element.clientWidth * 1.05);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return tall;
}
