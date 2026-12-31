import { useEffect, useEffectEvent } from 'react';

/** Does something after a while. Null stops the clock, and another moment starts it again. */
export function useLater(what: () => void, ms: number | null, moment: unknown) {
  const run = useEffectEvent(what);
  useEffect(() => {
    if (ms === null) return;
    const timer = setTimeout(run, ms);
    return () => clearTimeout(timer);
  }, [ms, moment]);
}
