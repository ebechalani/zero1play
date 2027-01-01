// Writing a word, one letter after the other.
import { matches } from '@zero1/engine-sdk/pads/match.ts';
import { ALONE, isGiven } from './words.ts';

export interface Progress {
  /** How many signs of the word stand already. */
  at: number;
  /** An e that may still come, after o was typed for œ. */
  extra?: string;
}

/** Spaces and hyphens stand there already. */
const skip = (word: readonly string[], at: number) => {
  while (at < word.length && isGiven(word[at])) at++;
  return at;
};
export const startOf = (word: readonly string[]): Progress => ({ at: skip(word, 0) });
export const isWritten = (word: readonly string[], { at }: Progress) => at >= word.length;

/** The place after so many more letters: the solution writes them one by one. */
export function placeAfter(word: readonly string[], at: number, letters: number): number {
  let place = at;
  for (let i = 0; i < letters; i++) place = skip(word, place + 1);
  return Math.min(place, word.length);
}

/** What the word looks like after this key, or null when it does not fit. لا is one key and two letters. */
export function type(word: readonly string[], progress: Progress, key: string, options: { loose: boolean }): Progress | null {
  // The space between two words may be typed as well.
  if (isGiven(key)) return progress;
  let next = progress;
  for (const sign of key) {
    if (next.extra && matches(sign, next.extra)) {
      next = { at: next.at };
      continue;
    }
    const wanted = word[next.at];
    if (wanted === undefined) return null;
    if (matches(sign, wanted, options)) next = { at: skip(word, next.at + 1) };
    // Hardly any keyboard has a key for œ.
    else if ((wanted === 'œ' && matches(sign, 'o')) || (wanted === 'æ' && matches(sign, 'a'))) next = { at: skip(word, next.at + 1), extra: 'e' };
    else return null;
  }
  return next;
}

const JOINER = '\u200D';

/** How each letter looks inside of its word: Arabic letters change their form when they join their neighbours. */
export function formsOf(word: readonly string[]): string[] {
  const isLetter = (sign: string | undefined) => sign !== undefined && /[\u0621-\u064A]/.test(sign);
  const joinsNext = (i: number) => isLetter(word[i]) && isLetter(word[i + 1]) && !ALONE.includes(word[i]) && word[i + 1] !== 'ء';
  return word.map((sign, i) => `${i > 0 && joinsNext(i - 1) ? JOINER : ''}${sign}${joinsNext(i) ? JOINER : ''}`);
}
