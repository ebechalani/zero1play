// Files that are still on their way to the thing on the page: an upload that runs, a recording that goes on.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Draft } from '../../../parts/useDraft.ts';

type Finish = () => Promise<void>;
type Add = (finish: Finish) => () => void;

export const Arrivals = createContext<Add>(() => () => {});

/** Until every file has arrived the thing counts as changed, so leaving asks first, and saving waits for them. */
export function useArrivals(draft: Draft<'resource'> | null): { draft: Draft<'resource'> | null; add: Add } {
  const finishers = useRef(new Set<Finish>());
  const newest = useRef(draft);
  newest.current = draft;
  const [count, setCount] = useState(0);
  const [isWaiting, setIsWaiting] = useState(false);
  const add = useCallback<Add>((finish) => {
    finishers.current.add(finish);
    setCount(finishers.current.size);
    return () => {
      finishers.current.delete(finish);
      setCount(finishers.current.size);
    };
  }, []);
  const save = async () => {
    setIsWaiting(true);
    await Promise.all([...finishers.current].map((finish) => finish()));
    setIsWaiting(false);
    return newest.current!.save();
  };
  return { add, draft: draft && (count > 0 || isWaiting) ? { ...draft, isDirty: true, isSaving: draft.isSaving || isWaiting, save } : draft };
}

/** Announces that something is on its way as long as `isOn`. `finish` ends it and resolves once it is part of the thing. */
export function useArrival(isOn: boolean, finish: Finish) {
  const add = useContext(Arrivals);
  const newest = useRef(finish);
  newest.current = finish;
  useEffect(() => (isOn ? add(() => newest.current()) : undefined), [isOn, add]);
}
