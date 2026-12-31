import { useEffect, useRef, useState } from 'react';

/** Milliseconds that a wrong answer stays to be seen. */
const LOOK = 1300;

/** The answer that was just refused, and how many there were. */
export function useMisses<T>(speed: number) {
  const [refused, setRefused] = useState<T | null>(null);
  const [misses, setMisses] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return {
    refused,
    misses,
    refuse(answer: T) {
      clearTimeout(timer.current);
      setMisses((before) => before + 1);
      setRefused(answer);
      timer.current = setTimeout(() => setRefused(null), LOOK / speed);
    },
    forget() {
      clearTimeout(timer.current);
      setRefused(null);
      setMisses(0);
    },
  };
}
