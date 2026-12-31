import { useCallback, useEffect, useRef, useState } from 'react';

/** `waiting`: changed and not saved yet. `failed`: the last try did not work; the next change tries again. */
export type SaveState = 'saved' | 'waiting' | 'saving' | 'failed';

export interface Autosave<T> {
  state: SaveState;
  /** Saves now, for example before leaving. Resolves to false when that did not work. */
  flush(): Promise<boolean>;
  /** Changes and saves what a closed screen has left behind, for something that arrives too late. False as long as it is open. */
  late(change: (value: T) => T): boolean;
}

/**
 * Saves a value a moment after its last change, one save at a time, and once more
 * when the screen closes. The first value counts as saved.
 */
export function useAutosave<T>(value: T, save: (value: T) => Promise<unknown>, delay = 800): Autosave<T> {
  const [state, setState] = useState<SaveState>('saved');
  const work = useRef({ value, saved: value, save, busy: null as Promise<boolean> | null, timer: 0, open: true });
  work.current.value = value;
  work.current.save = save;

  const flush = useCallback(async (): Promise<boolean> => {
    const now = work.current;
    clearTimeout(now.timer);
    // Somebody may have gone on writing while the last version was being saved.
    while (now.busy || !Object.is(now.value, now.saved)) {
      if (now.busy) {
        if (!(await now.busy)) return false;
        continue;
      }
      const wanted = now.value;
      if (now.open) setState('saving');
      now.busy = now.save(wanted).then(
        () => {
          now.saved = wanted;
          return true;
        },
        (error: unknown) => {
          console.error('Saving did not work.', error);
          return false;
        },
      );
      const done = await now.busy;
      now.busy = null;
      if (!done) {
        if (now.open) setState('failed');
        return false;
      }
    }
    if (now.open) setState('saved');
    return true;
  }, []);

  useEffect(() => {
    const now = work.current;
    if (Object.is(value, now.saved)) return;
    setState((before) => (before === 'saving' ? before : 'waiting'));
    clearTimeout(now.timer);
    now.timer = window.setTimeout(() => void flush(), delay);
  }, [value, delay, flush]);

  useEffect(() => {
    const now = work.current;
    now.open = true;
    // A closed window or a tablet that goes to sleep must not cost the last minute of work.
    const leave = () => document.visibilityState === 'hidden' && void flush();
    document.addEventListener('visibilitychange', leave);
    return () => {
      now.open = false;
      document.removeEventListener('visibilitychange', leave);
      void flush();
    };
  }, [flush]);

  const late = useCallback(
    (change: (value: T) => T) => {
      const now = work.current;
      if (now.open) return false;
      now.value = change(now.value);
      void flush();
      return true;
    },
    [flush],
  );

  return { state, flush, late };
}
