// Puzzles: everything that belongs to the other side is taken in one go, at once or after giving one piece away.
import { countOf } from './board.ts';
import type { DraughtsMove, DraughtsRules, DraughtsState } from './rules.ts';

const clears = (state: DraughtsState, { took }: DraughtsMove) => took.length === countOf(state.cells, state.turn === 0 ? 1 : 0);
/** The moves that take everything. */
export const clearingMoves = (rules: DraughtsRules, state: DraughtsState) => rules.moves(state).filter((move) => clears(state, move));

/** The moves after which everything can be taken in one go, whatever the other side answers. */
export const openingMoves = (rules: DraughtsRules, state: DraughtsState) =>
  rules.moves(state).filter((move) => {
    const next = rules.play(state, move);
    const answers = rules.moves(next);
    return answers.length > 0 && answers.every((answer) => clearingMoves(rules, rules.play(next, answer)).length > 0);
  });

/** What to play now, with so many moves left. */
export const solutionOf = (rules: DraughtsRules, state: DraughtsState, left: number): DraughtsMove | null => (left > 1 ? openingMoves : clearingMoves)(rules, state)[0] ?? null;

/** What the other side does after a first move: it takes when it can. */
export const answerOf = (rules: DraughtsRules, state: DraughtsState): DraughtsMove | null => rules.moves(state)[0] ?? null;
