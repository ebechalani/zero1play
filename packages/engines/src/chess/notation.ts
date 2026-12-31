// Positions and places as chess players write them.
import type { Cells } from './board.ts';
import type { ChessState } from './rules.ts';

/** The place a1, b1 … h8. On a smaller board the letters and numbers begin in the same corner. */
export const placeName = (at: number, cols: number, rows: number) => `${'abcdefgh'[at % cols]!}${rows - Math.floor(at / cols)}`;
export const placeOf = (name: string, cols = 8, rows = 8) => (rows - Number(name[1])) * cols + 'abcdefgh'.indexOf(name[0]!);

const spread = (rows: string): Cells => rows.replaceAll('/', '').replace(/\d/g, (count) => '.'.repeat(Number(count)));

/** Reads a position in the notation of Forsyth and Edwards, for example `4k3/8/8/8/8/8/8/4K2R w K - 0 1`. */
export function readPosition(text: string): ChessState {
  const [rows = '', turn = 'w', castle = '-', jumped = '-', quiet = '0'] = text.split(' ');
  return { cells: spread(rows), turn: turn === 'b' ? 1 : 0, castle: castle === '-' ? '' : castle, jumped: jumped === '-' ? -1 : placeOf(jumped), quiet: Number(quiet), taken: '' };
}
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
