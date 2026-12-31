// Tunes, and what follows after a while. All of it stands still while the game is paused, and ends with the round.
import { useEffect, useRef } from 'react';

interface Timer {
  what(): void;
  /** Milliseconds, and since when they run. */
  left: number;
  since: number;
  id?: ReturnType<typeof setTimeout>;
}

export function useTimers(isHeld: boolean) {
  const timers = useRef(new Set<Timer>());
  const held = useRef(isHeld);
  const start = (timer: Timer) => {
    timer.since = performance.now();
    timer.id = setTimeout(() => {
      timers.current.delete(timer);
      timer.what();
    }, timer.left);
  };
  useEffect(() => {
    const running = timers.current;
    held.current = isHeld;
    if (!isHeld) running.forEach(start);
    return () => {
      held.current = true;
      running.forEach((timer) => {
        clearTimeout(timer.id);
        timer.left = Math.max(0, timer.left - (performance.now() - timer.since));
        timer.since = performance.now();
      });
    };
  }, [isHeld]);

  const after = (ms: number, what: () => void) => {
    const timer: Timer = { what, left: ms, since: performance.now() };
    timers.current.add(timer);
    if (!held.current) start(timer);
  };
  return { after, wait: (ms: number) => new Promise<void>((resolve) => after(ms, resolve)) };
}
