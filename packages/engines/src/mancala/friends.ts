// How well the friend plays.
import type { Rng } from '@zero1/core';
import { other } from '../kit/match/rules.ts';
import { bestMove, kinder, type Strength } from '../kit/match/search.ts';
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

/** The careless friend sees a harvest only now and then, and one that is ahead hardly ever. */
const NOTICES = 0.3;
/** So many seeds ahead are enough. */
const AHEAD = 4;

/** Sows somewhere, without a thought. `losses`: matches the child has lost in this round. Then this friend also leaves something to harvest. */
export function dream(board: Board, rng: Rng, game: Game, losses = 0): number {
  const { turn, stores } = board;
  const rules = seedRules(game);
  const moves = rules.moves(board);
  const isRich = (state: Board, pit: number) => sow(state, pit, game).taken.length > 0;
  const kindness = losses + (stores[turn] - stores[other(turn)] >= AHEAD ? 1 : 0);
  // Those with a harvest come first.
  if (isRich(board, moves[0]!) && rng.next() < NOTICES * 0.3 ** kindness) return moves[0]!;
  const poor = moves.filter((pit) => !isRich(board, pit));
  const gifts = kindness === 0 ? [] : poor.filter((pit) => {
    const next = rules.play(board, pit);
    const answers = rules.moves(next);
    return answers.length > 0 && isRich(next, answers[0]!);
  });
  return rng.pick(gifts.length > 0 ? gifts : poor.length > 0 ? poor : moves);
}

/** The move of a friend. After every match that the child has lost it dreams more often, so that patience is always rewarded. */
export function answerOf(friend: MancalaRound['friend'], strength: Strength, board: Board, rng: Rng, game: Game, losses: number): number {
  if (friend === 'careless' || rng.next() > (friend === 'attentive' ? 0.75 : 1) * 0.5 ** losses) return dream(board, rng, game, losses);
  return bestMove(seedRules(game), board, kinder(strength, losses), rng).move;
}
export const advise = (board: Board, game: Game) => bestMove(seedRules(game), board, TIPS, null).move;
