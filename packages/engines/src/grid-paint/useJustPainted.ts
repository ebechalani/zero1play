import { useRef } from 'react';

/** Milliseconds between the two taps of a quick finger. */
const DOUBLE = 400;

/** Small children often tap twice. The second tap must not take away what the first one has painted. */
export function useJustPainted() {
  const last = useRef({ index: -1, at: 0 });
  return {
    remember(index: number) {
      last.current = { index, at: performance.now() };
    },
    is: (index: number) => last.current.index === index && performance.now() - last.current.at < DOUBLE,
  };
}
