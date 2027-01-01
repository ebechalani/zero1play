import { useCallback, useEffect, useMemo, useRef } from 'react';

interface Plan {
  what(): void;
  /** Milliseconds that are left. */
  rest: number;
  since: number;
  timer?: ReturnType<typeof setTimeout>;
}

/**
 * Things that happen a little later, such as the next note of a tune or a card that turns back. They stand still while
 * `holds` is true (a good value is `env.held`), go on afterwards, and are forgotten when the stage has gone.
 */
export function useLater(holds: boolean) {
  const plans = useRef(new Set<Plan>());
  const isHeld = useRef(holds);
  const start = useCallback((plan: Plan) => {
    // What was planned while the stage was still being put together runs already.
    clearTimeout(plan.timer);
    plan.since = performance.now();
    plan.timer = setTimeout(() => {
      plans.current.delete(plan);
      plan.what();
    }, plan.rest);
  }, []);
  useEffect(() => {
    isHeld.current = holds;
    const all = plans.current;
    if (!holds) all.forEach(start);
    return () => {
      // Whoever still waits for a voice when the stage has gone starts nothing any more.
      isHeld.current = true;
      for (const plan of all) {
        clearTimeout(plan.timer);
        if (!holds) plan.rest = Math.max(0, plan.rest - (performance.now() - plan.since));
      }
    };
  }, [holds, start]);
  return useMemo(() => {
    const forget = (plan: Plan) => {
      clearTimeout(plan.timer);
      plans.current.delete(plan);
    };
    /** Like `setTimeout`. What it returns calls it off. */
    const later = (what: () => void, ms: number) => {
      const plan: Plan = { what, rest: ms, since: 0 };
      plans.current.add(plan);
      if (!isHeld.current) start(plan);
      return () => forget(plan);
    };
    return {
      later,
      wait: (ms: number) => new Promise<void>((resolve) => later(resolve, ms)),
      forgetAll: () => plans.current.forEach(forget),
    };
  }, [start]);
}
