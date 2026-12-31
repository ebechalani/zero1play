import { useEffect, useState } from 'react';
import { showPace } from '@zero1/engine-sdk';

/** Milliseconds for each number, so that everybody sees who is left alone. */
const LOOK = 1300;

/** How many of the rest a shown solution has sent in already. All times count from the beginning, so a slow computer is not late at the end. */
export function useShown(isShowing: boolean, rest: number, speed: number): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!isShowing) return;
    const every = showPace(rest, LOOK / speed);
    const timers = Array.from({ length: rest }, (_, i) => setTimeout(() => setShown(i + 1), (i + 1) * every));
    return () => timers.forEach(clearTimeout);
  }, [isShowing, rest, speed]);
  return shown;
}
