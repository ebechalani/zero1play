import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
const awaited = new WeakSet<FontFace>();
let picture = 0;

/** Fonts often arrive together. Everything is measured once for all of them, before the page is painted again. */
function tellAll(): void {
  cancelAnimationFrame(picture);
  picture = requestAnimationFrame(() => listeners.forEach((tell) => tell()));
}

/**
 * Calls `tell` whenever letters have arrived: the real ones are wider than those that stood in for them.
 * Every font is asked by itself, because Safari never sends the event `loadingdone`.
 */
export function onLetters(tell: () => void): () => void {
  for (const font of document.fonts ?? []) {
    if (awaited.has(font)) continue;
    awaited.add(font);
    font.loaded.then(tellAll, () => {});
  }
  listeners.add(tell);
  return () => void listeners.delete(tell);
}

const fontsHere = () => Array.from(document.fonts ?? []).filter(({ status }) => status === 'loaded').length;

/** How many fonts have arrived. What was measured with fewer of them has to be measured again. */
export const useLetters = (): number => useSyncExternalStore(onLetters, fontsHere, () => 0);
