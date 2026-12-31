import { useCallback, useEffect, useRef } from 'react';
import type { StageApi } from '@zero1/engine-sdk';
import type { Horn } from './fleet.ts';

/** Plays a few notes one after the other. A new horn interrupts the last one, and nothing sounds during a pause or after the game has gone. */
export function useHorn(api: Pick<StageApi, 'note'>, isPaused: boolean): (horn: Horn) => void {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = useCallback(() => timers.current.splice(0).forEach(clearTimeout), []);
  useEffect(() => stop, [stop, isPaused]);
  return useCallback(
    ({ notes, every, ...options }) => {
      stop();
      const [first, ...rest] = notes;
      api.note(first, options);
      timers.current = rest.map((note, i) => setTimeout(() => api.note(note, options), (i + 1) * every * 1000));
    },
    [api, stop],
  );
}
