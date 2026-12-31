// How the way out counts for the stars. Nobody has to find the shortest way: a few detours are elegant enough.
import type { AttemptReport } from '@zero1/engine-sdk';

export const isElegant = (moves: number, best: number) => moves <= best * 1.5 + 1;
export const isShort = (moves: number, best: number) => moves <= best * 2.5 + 2;

/** Getting out always counts. Only that is heard, the rest is quiet. */
export const reportsFor = (moves: number, best: number): AttemptReport[] => [
  { question: 'short', correct: isShort(moves, best), quiet: true },
  { question: 'elegant', correct: isElegant(moves, best), quiet: true },
  { question: 'out', correct: true },
];
