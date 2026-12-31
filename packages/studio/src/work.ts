import { useCallback, useMemo, useState } from 'react';
import type { Status } from '@zero1/core';
import { arrivals } from './arrivals.ts';
import { useAutosave, type SaveState } from './autosave.ts';
import { useHistory, type History } from './history.ts';

export interface Work<T> {
  /** As it is now, saved or not. */
  value: T;
  history: History<T>;
  /** Draft, published or hidden. Not a part of undo. */
  setStatus(status: Status): void;
  state: SaveState;
  /** Saves at once, together with a recording that is still going on. False when that did not work. */
  flush(): Promise<boolean>;
}

/** What somebody makes in an editor: every step can be taken back, and all of it saves itself. */
export function useWork<T extends { status: Status }>(initial: T, onSave: (value: T) => Promise<unknown>): Work<T> {
  const steps = useHistory(initial);
  const { value: present, change: step } = steps;
  const [status, setStatus] = useState(initial.status);
  const value = useMemo(() => (present === initial && status === initial.status ? initial : { ...present, status }), [present, status, initial]);
  const { state, flush: save, late } = useAutosave(value, onSave);
  const change = useCallback<History<T>['change']>(
    (next, kind) => {
      // Somebody left while they were recording. Their voice arrives when the editor is already closed.
      if (!late(typeof next === 'function' ? (next as (value: T) => T) : () => next)) step(next, kind);
    },
    [late, step],
  );
  const history = useMemo(() => ({ ...steps, change }), [steps, change]);
  const flush = useCallback(async () => {
    await arrivals.finish();
    return save();
  }, [save]);
  return { value, history, setStatus, state, flush };
}
