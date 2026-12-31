// Finding mates, for the puzzles.
import { EMPTY, KING } from './board.ts';
import type { ChessMove, ChessRules, ChessState } from './rules.ts';

export const isMate = (rules: ChessRules, state: ChessState) => rules.moves(state).length === 0 && rules.inCheck(state) >= 0;
/** Every move that gives mate at once. */
export const matesIn = (rules: ChessRules, state: ChessState): ChessMove[] => rules.moves(state).filter((move) => isMate(rules, rules.play(state, move)));

/** Every first move after which the other side can do what it likes, and there is mate with the next one. */
export const keysIn = (rules: ChessRules, state: ChessState): ChessMove[] =>
  rules.moves(state).filter((move) => {
    const after = rules.play(state, move);
    const replies = rules.moves(after);
    return replies.length > 0 && replies.every((reply) => matesIn(rules, rules.play(after, reply)).length > 0);
  });

/**
 * What the other side answers in a puzzle. When the move was right it is the answer that leaves the
 * fewest mates. When it was not, it shows how the king gets away. `left` moves were still to come.
 */
export function answerTo(rules: ChessRules, state: ChessState, left: number): ChessMove | null {
  let best: ChessMove | null = null;
  let least = Infinity;
  for (const move of rules.moves(state)) {
    const mates = left > 0 ? matesIn(rules, rules.play(state, move)).length : 0;
    // The king itself runs away most clearly, or it takes who attacks it.
    const isKing = Math.abs('.PNBRQK'.indexOf(state.cells[move.from]!.toUpperCase())) === KING;
    const cost = mates * 10 + (isKing ? 0 : 4) + (state.cells[move.to] === EMPTY ? 1 : 0);
    if (cost < least) [best, least] = [move, cost];
  }
  return best;
}
