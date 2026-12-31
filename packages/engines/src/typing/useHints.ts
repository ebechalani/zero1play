import { useEffect, useEffectEvent, useRef } from 'react';

/** Helps with the first thing on the screen, once for every hint. When nothing is there yet, the hint waits for it. */
export function useHints(hint: number, first: number | undefined, help: (index: number) => void) {
  const given = useRef(0);
  const give = useEffectEvent(help);
  useEffect(() => {
    if (hint <= given.current || first === undefined) return;
    given.current = hint;
    give(first);
  }, [hint, first]);
}
