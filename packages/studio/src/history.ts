import { useCallback, useMemo, useState } from 'react';

/** Everything one could step back to. The oldest steps are forgotten first. */
export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
  /** What the last change was about. Changes of the same kind in a row become one step. */
  kind: string | null;
  changedAt: number;
}

const MOST_STEPS = 100;
/** Letters typed one after the other are one change, as long as nobody stops to think. */
const PAUSE_MS = 1200;

export const startHistory = <T,>(present: T): HistoryState<T> => ({ past: [], present, future: [], kind: null, changedAt: 0 });

/** `kind` names what is being changed, such as `title`. Without it, every change is a step of its own. */
export function addStep<T>(state: HistoryState<T>, next: T, kind: string | null, now: number): HistoryState<T> {
  if (Object.is(next, state.present)) return state;
  const goesOn = kind !== null && kind === state.kind && now - state.changedAt < PAUSE_MS && state.past.length > 0;
  return {
    past: goesOn ? state.past : [...state.past, state.present].slice(-MOST_STEPS),
    present: next,
    future: [],
    kind,
    changedAt: now,
  };
}

export function stepBack<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) return state;
  return { past: state.past.slice(0, -1), present: state.past.at(-1)!, future: [state.present, ...state.future], kind: null, changedAt: 0 };
}

export function stepForward<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0) return state;
  return { past: [...state.past, state.present], present: state.future[0], future: state.future.slice(1), kind: null, changedAt: 0 };
}

export interface History<T> {
  value: T;
  /** Changes the value. A function gets the newest one, so quick changes never overwrite each other. */
  change(next: T | ((value: T) => T), kind?: string): void;
  undo(): void;
  redo(): void;
  canUndo: boolean;
  canRedo: boolean;
}

/** A value that remembers its earlier states. */
export function useHistory<T>(initial: T | (() => T)): History<T> {
  const [state, setState] = useState(() => startHistory(typeof initial === 'function' ? (initial as () => T)() : initial));
  const change = useCallback((next: T | ((value: T) => T), kind?: string) => {
    const now = Date.now();
    setState((before) => addStep(before, typeof next === 'function' ? (next as (value: T) => T)(before.present) : next, kind ?? null, now));
  }, []);
  const undo = useCallback(() => setState(stepBack), []);
  const redo = useCallback(() => setState(stepForward), []);
  return useMemo(
    () => ({ value: state.present, change, undo, redo, canUndo: state.past.length > 0, canRedo: state.future.length > 0 }),
    [state, change, undo, redo],
  );
}
