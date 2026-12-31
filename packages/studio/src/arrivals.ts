// Recordings that are still going on, or on their way into what is being edited. There is one
// microphone, so there is one list for the whole app. Whoever saves or leaves lets them arrive first.
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

export interface Arrival {
  /** Ends the recording. Resolves once it is part of what is being edited, or cannot become it. Never rejects. */
  finish(): Promise<void>;
  /** Forgets it, for somebody who throws their changes away. */
  drop(): void;
}

const store = createStore<{ expected: readonly Arrival[] }>(() => ({ expected: [] }));

export const arrivals = {
  /** Announces a recording. Returns what to call as soon as it has arrived. */
  add(arrival: Arrival): () => void {
    store.setState(({ expected }) => ({ expected: [...expected, arrival] }));
    return () => store.setState(({ expected }) => ({ expected: expected.filter((one) => one !== arrival) }));
  },
  async finish(): Promise<void> {
    await Promise.all(store.getState().expected.map((one) => one.finish()));
  },
  /** Lets everything arrive and then goes on. When nobody records, that is at once. */
  finishThen(next: () => void): void {
    if (store.getState().expected.length === 0) next();
    else void arrivals.finish().then(next);
  },
  drop(): void {
    for (const one of store.getState().expected) one.drop();
  },
};

/** True as long as something is on its way. */
export const useIsArriving = (): boolean => useStore(store, ({ expected }) => expected.length > 0);
