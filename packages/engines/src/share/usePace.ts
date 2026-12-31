import { useRef } from 'react';

/** Steps that keep to the clock: when a slow tablet is late, several are due at once, and the end comes in time. */
export function usePace() {
  const clock = useRef({ pace: 1, start: 0, done: 0 });
  return {
    begin(pace: number) {
      clock.current = { pace, start: performance.now(), done: 0 };
    },
    /** How many steps are due by now, at least one. */
    due() {
      const now = clock.current;
      const steps = Math.max(1, Math.floor((performance.now() - now.start) / now.pace) - now.done);
      now.done += steps;
      return steps;
    },
    pace: () => clock.current.pace,
  };
}
