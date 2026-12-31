// Whoever has a real keyboard can put the one on the screen away. It stays away in the next rounds too.
import { createContext, useSyncExternalStore } from 'react';

/** Puts the keyboard away. Null where that is not possible. */
export const FoldContext = createContext<(() => void) | null>(null);

let isFolded = false;
const watchers = new Set<() => void>();

export function setFolded(value: boolean) {
  isFolded = value;
  for (const changed of watchers) changed();
}

export const useFolded = () =>
  useSyncExternalStore(
    (changed) => {
      watchers.add(changed);
      return () => watchers.delete(changed);
    },
    () => isFolded,
  );

/** A device with a mouse nearly always has a real keyboard as well. A phone keeps its keys on the screen. */
export const mayFold = () => typeof matchMedia !== 'function' || matchMedia('(any-hover: hover)').matches;
