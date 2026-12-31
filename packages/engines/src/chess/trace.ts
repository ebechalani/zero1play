import type { Trace } from './Board.tsx';
import { rookOf, type ChessMove, type ChessState } from './rules.ts';

/** What a move did, read from the position after it. */
export function traceOf(after: ChessState, move: ChessMove | null): Trace | null {
  if (!move) return null;
  const rook = rookOf(after.cells[move.to]!, move);
  return { slides: [[move.from, move.to], ...(rook ? [rook] : [])], gone: after.took < 0 ? undefined : { at: after.took, cell: after.taken.at(-1)! } };
}
