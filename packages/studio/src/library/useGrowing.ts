import { useEffect, useRef, useState, type RefObject } from 'react';

const STEP = 60;

/**
 * Shows a long list little by little: more appears as somebody scrolls to its end, which is
 * marked with an element that gets the ref. Starts over when `key` changes.
 */
export function useGrowing(total: number, key: unknown): { count: number; end: RefObject<HTMLElement | null> } {
  const [count, setCount] = useState(STEP);
  const [shownFor, setShownFor] = useState(key);
  const end = useRef<HTMLElement>(null);
  if (key !== shownFor) {
    setShownFor(key);
    setCount(STEP);
  }
  const more = count < total;
  useEffect(() => {
    const element = end.current;
    if (!more || !element) return;
    const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && setCount((before) => before + STEP), { rootMargin: '400px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [more, count]);
  return { count: Math.min(count, total), end };
}
