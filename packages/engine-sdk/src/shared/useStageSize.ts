import { useLayoutEffect, useState, type RefObject } from 'react';

export interface Size {
  width: number;
  height: number;
}

const UNKNOWN: Size = { width: 0, height: 0 };

/**
 * The room inside an element, padding included. It is zero only until the first measurement, which comes before anything
 * is painted. While a tablet is being turned, a box may lose its height for a moment. Its size then stays what it was:
 * nobody can draw in a room without a height.
 */
export function useStageSize(ref: RefObject<HTMLElement | null>): Size {
  const [size, setSize] = useState(UNKNOWN);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = element;
      setSize((before) => {
        if ((width === 0 || height === 0) && before.width > 0 && before.height > 0) return before;
        return before.width === width && before.height === height ? before : { width, height };
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}
