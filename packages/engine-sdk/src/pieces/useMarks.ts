import { useCallback, useEffect, useRef, useState } from 'react';
import type { PieceState } from './Tile.tsx';

/** How long a piece shows that it was not the right one. */
const MOMENT = 1100;

export interface Marks {
  /** The state of a piece. `idle` when nothing was said about it. */
  of(id: string): PieceState;
  /** Shows a state for a moment, for example `retry`. */
  flash(id: string, state: PieceState): void;
  /** Shows a state until it is changed or cleared, for example `correct`. */
  set(id: string, state: PieceState): void;
  clear(): void;
}

/** Remembers how pieces react to an answer: "not this one" for a moment, "right" for good. */
export function useMarks(speed = 1): Marks {
  const [marks, setMarks] = useState<Readonly<Record<string, PieceState>>>({});
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const set = useCallback((id: string, state: PieceState) => {
    clearTimeout(timers.current.get(id));
    setMarks((before) => ({ ...before, [id]: state }));
  }, []);
  const flash = useCallback(
    (id: string, state: PieceState) => {
      set(id, state);
      timers.current.set(id, setTimeout(() => set(id, 'idle'), MOMENT / speed));
    },
    [set, speed],
  );
  const clear = useCallback(() => {
    timers.current.forEach(clearTimeout);
    setMarks({});
  }, []);
  return { of: (id) => marks[id] ?? 'idle', flash, set, clear };
}
