// How well the friend plays.
import type { Rng } from '@zero1/core';
import { bestMove, type Strength } from '../kit/match/search.ts';
import type { MancalaRound } from './logic.ts';
import { seedRules, sow, type Board, type Game } from './rules.ts';

export const STRENGTHS: Record<MancalaRound['friend'], Strength> = {
  // Only for tips: this friend does not think at all, see `dream`.
  careless: { positions: 1500, depth: 4, overlooks: 0, variety: 0 },
  attentive: { positions: 600, depth: 2, overlooks: 0.5, variety: 8 },
  // It still overlooks something now and then, so a child who thinks can win.
  strong: { positions: 3000, depth: 6, overlooks: 0.12, variety: 2 },
};
export const TIPS: Strength = { positions: 4000, depth: 6, overlooks: 0, variety: 0 };

/** The careless friend sows somewhere, and sees a harvest only now and then. A child who looks for one is better than that. */
const NOTICES = 0.3;
export function dream(board: Board, rng: Rng, game: Game): number {
  // Those with a harvest come first.
  const moves = seedRules(game).moves(board);
  return rng.next() < NOTICES && sow(board, moves[0]!, game).taken.length > 0 ? moves[0]! : rng.pick(moves);
}
export const advise = (board: Board, game: Game) => bestMove(seedRules(game), board, TIPS, null).move;
