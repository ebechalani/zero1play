// Guessing a number by higher and lower. Without React, so that tests can try it.

/** What is still possible, both ends included. */
export interface Span {
  low: number;
  high: number;
}
export type Answer = 'higher' | 'lower' | 'found';

export const answerTo = (guess: number, secret: number): Answer => (guess === secret ? 'found' : guess < secret ? 'higher' : 'lower');

/** The line gets shorter from the side where the number cannot be. */
export function cut({ low, high }: Span, guess: number, answer: Answer): Span {
  if (answer === 'higher') return { low: Math.max(low, guess + 1), high };
  if (answer === 'lower') return { low, high: Math.min(high, guess - 1) };
  return { low: guess, high: guess };
}

/** The best number to ask for. */
export const middleOf = ({ low, high }: Span) => Math.floor((low + high) / 2);

/** Whoever always asks for the middle never needs more tries than this. */
export const cleverGuesses = (max: number) => Math.floor(Math.log2(max)) + 1;

/** Tries that still count as good, and as very good. */
export const goalsFor = (max: number) => ({ good: cleverGuesses(max) + 3, great: cleverGuesses(max) });

/** Distances between numbers that people like to read. */
const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500];

/** The numbers that are written on the line: its ends, and round ones between them, never closer than there is room for. */
export function labelsFor({ low, high }: Span, room: number): number[] {
  const length = high - low;
  if (length === 0) return [low];
  const step = STEPS.find((step) => length / step <= room) ?? STEPS.at(-1)!;
  const round: number[] = [];
  for (let n = Math.ceil(low / step) * step; n <= high; n += step) if (n - low >= step * 0.7 && high - n >= step * 0.7) round.push(n);
  return [low, ...round, high];
}
