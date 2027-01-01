import { useLayoutEffect, useRef } from 'react';

/** Small fingers and stiff hands press a key twice. So soon, in milliseconds, nobody has looked at the next thing. */
const TWICE = 450;

/**
 * Remembers the last right key. Its second press by accident is no mistake, if it does not fit the next thing. The time
 * begins when `next` can be seen, or a slow tablet would have used it up already.
 */
export function useTwice(next: number | undefined) {
  const last = useRef({ sign: '', at: -Infinity });
  useLayoutEffect(() => {
    last.current.at = performance.now();
  }, [next]);
  return {
    remember: (sign: string) => void (last.current = { sign, at: performance.now() }),
    isTwice: (sign: string) => sign === last.current.sign && performance.now() - last.current.at < TWICE,
  };
}
