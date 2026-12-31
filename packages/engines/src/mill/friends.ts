// How well the friend plays on each board.
import { FRIENDS, growing, type Strength } from '../kit/match/search.ts';
import type { BoardName } from './board.ts';
import type { MillRound } from './logic.ts';

/** The kit makes a friend kinder after every match the child has lost, but only one that can overlook something. */
const HUMAN = 0.04;
const LONG: Record<MillRound['friend'], Strength> = {
  careless: FRIENDS.careless,
  attentive: { ...FRIENDS.attentive, overlooks: 0.25 },
  strong: { ...FRIENDS.strong, positions: 12_000, variety: 4, overlooks: HUMAN },
};
const STRENGTHS: Record<BoardName, Record<MillRound['friend'], Strength>> = {
  // The strong friend looks four moves ahead. Any further, and nobody could ever win.
  three: { careless: FRIENDS.careless, attentive: { ...FRIENDS.attentive, depth: 3, overlooks: 0.35 }, strong: { ...FRIENDS.strong, depth: 4, overlooks: HUMAN } },
  six: LONG,
  nine: LONG,
};
export const strengthOf = ({ board, friend }: Pick<MillRound, 'board' | 'friend'>, roundIndex: number, roundCount: number) => growing(STRENGTHS[board][friend], roundIndex, roundCount);
