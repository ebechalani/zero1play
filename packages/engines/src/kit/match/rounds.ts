// What a round of a board game holds. For `logic.ts`: this file is small, and nothing comes along with it.
import type { Difficulty, Rng } from '@zero1/core';

export interface MatchRound {
  /** Where the chance of the friend comes from. */
  seed: number;
  begins: 'child' | 'friend';
}

/** On the first level the child always begins. Later both take turns, and the child has the first match. */
export const planMatches = (rng: Rng, count: number, difficulty: Difficulty): MatchRound[] =>
  Array.from({ length: count }, (_, i) => ({ seed: rng.int(1, 0x7fffffff), begins: difficulty === 1 || i % 2 === 0 ? 'child' : 'friend' }));
