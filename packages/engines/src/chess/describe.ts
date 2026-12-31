import type { Locale } from '@zero1/i18n';
import { EMPTY, kindOf } from './board.ts';
import { placeName } from './notation.ts';
import { rookOf, type ChessMove, type ChessState } from './rules.ts';
import { NAMES, S } from './strings.ts';

/** A move in words, for those who listen to the screen. `state` is the position before it. */
export function describeMove(t: Locale['t'], { cells, jumped }: ChessState, move: ChessMove, cols: number, rows: number): string {
  const [from, to] = [placeName(move.from, cols, rows), placeName(move.to, cols, rows)];
  const [cell, there] = [cells[move.from]!, cells[move.to]!];
  if (rookOf(cell, move)) return t(S.castles, { to });
  const piece = t(NAMES[kindOf(cell)]);
  const other = there !== EMPTY ? kindOf(there) : kindOf(cell) === 'pawn' && move.to === jumped && (move.to - move.from) % cols !== 0 ? 'pawn' : null;
  return other ? t(S.took, { piece, from, to, other: t(NAMES[other]) }) : t(S.moved, { piece, from, to });
}
