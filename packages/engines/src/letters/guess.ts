// The rules of the hidden word, without a screen.
import { fits, type Letter } from './words.ts';

/** With so many clouds it rains. */
export const CLOUDS = 7;

export interface Guesses {
  /** Every key that was tried, in its order. */
  tried: readonly string[];
  /** The places whose letter was found. */
  found: ReadonlySet<number>;
  /** Keys whose letter is not in the word. */
  misses: number;
}
export const NOTHING: Guesses = { tried: [], found: new Set(), misses: 0 };

export const placesOf = (letters: readonly Letter[], key: string) => letters.flatMap(({ sign }, i) => (fits(key, sign) ? [i] : []));

/** What a key changes. The same key twice changes nothing. */
export function guess(letters: readonly Letter[], before: Guesses, key: string): Guesses {
  if (before.tried.includes(key)) return before;
  const places = placesOf(letters, key);
  return {
    tried: [...before.tried, key],
    found: new Set([...before.found, ...places]),
    misses: before.misses + (places.length === 0 ? 1 : 0),
  };
}
export const isFound = (letters: readonly Letter[], { found }: Guesses) => found.size === letters.length;
export const isRaining = ({ misses }: Guesses) => misses >= CLOUDS;
