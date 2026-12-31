// How good a position looks without looking ahead. 100 is a pawn.
import type { Side } from '../kit/match/rules.ts';
import { KING, PAWN, type Numbers } from './board.ts';
import type { Game } from './rules.ts';

export const WORTH = [0, 100, 320, 330, 500, 900, 0];
/** What a pawn on its way is worth more, by the rows it has gone. */
const ADVANCE = [0, 0, 4, 10, 24, 50, 95, 0];
/** Knights, bishops, rooks and queens of one side at the beginning. */
const ALL = 3200;

/** How much a place is worth for a piece, seen from its own side: `row` 0 is the first row at home. */
function placeWorth(piece: number, x: number, row: number, cols: number): number {
  const middle = Math.max(Math.abs(x - (cols - 1) / 2), Math.abs(row - 3.5));
  const isCentre = x === 3 || x === 4;
  switch (piece) {
    case 1: return ADVANCE[row]! + (isCentre ? [0, -12, 3, 16, 14, 6, 0, 0][row]! : x > 4 && row < 4 ? -4 * (row - 1) : 0);
    case 2: return 22 - 13 * middle - (row === 0 ? 8 : 0);
    case 3: return 12 - 5 * middle - (row === 0 ? 10 : 0);
    case 4: return (row === 6 ? 20 : 0) + (row === 0 && isCentre ? 6 : 0);
    case 5: return 3 - 2 * middle - (row > 0 && row < 3 ? 2 : 0);
    default: return row === 0 ? [20, 24, 22, -10, 0, -12, 30, 22][x]! : -18 * row;
  }
}

export function judgeOf({ cols, rows, goal }: Game): (numbers: Numbers, side: Side) => number {
  const size = cols * rows;
  /** For each piece and each place, light and dark. */
  const table = Array.from({ length: 7 }, (_, piece) =>
    [0, 1].map((side) => Float64Array.from({ length: size }, (_, at) => (piece === 0 ? 0 : WORTH[piece]! + placeWorth(piece, at % cols, side === 0 ? rows - 1 - Math.floor(at / cols) : Math.floor(at / cols), cols)))),
  );
  const distance = (one: number, two: number) => Math.max(Math.abs((one % cols) - (two % cols)), Math.abs(Math.floor(one / cols) - Math.floor(two / cols)));
  const fromMiddle = (at: number) => Math.abs((at % cols) - (cols - 1) / 2) + Math.abs(Math.floor(at / cols) - (rows - 1) / 2);

  /** For light. */
  const chess = (numbers: Numbers) => {
    let sum = 0;
    const [kings, armies] = [[-1, -1], [0, 0]];
    for (let at = 0; at < size; at++) {
      const number = numbers[at]!;
      if (number === 0) continue;
      const [piece, side] = number > 0 ? [number, 0] : [-number, 1];
      if (piece === KING) {
        kings[side] = at;
        continue;
      }
      if (piece !== PAWN) armies[side]! += WORTH[piece]!;
      sum += side === 0 ? table[piece]![0]![at]! : -table[piece]![1]![at]!;
    }
    for (const side of [0, 1]) {
      const [king, enemy, sign] = [kings[side]!, kings[1 - side]!, side === 0 ? 1 : -1];
      if (king < 0 || enemy < 0) continue;
      // While the others are strong a king hides in a corner. Later it comes out to help.
      const danger = Math.min(1, armies[1 - side]! / ALL);
      sum += sign * (danger * table[KING]![side]![king]! + (1 - danger) * (20 - 7 * fromMiddle(king)));
      // Whoever is far ahead drives the lonely king to the edge and brings the own king near.
      if (armies[1 - side]! <= 330 && armies[side]! >= armies[1 - side]! + 400) sum += sign * (12 * fromMiddle(enemy) - 9 * distance(king, enemy));
    }
    return sum;
  };

  /** For the battle of the pawns: how far they have come, and whether somebody can still stop them. */
  const pawns = (numbers: Numbers) => {
    let sum = 0;
    for (let at = 0; at < size; at++) {
      const number = numbers[at]!;
      if (number === 0 || Math.abs(number) === KING) continue;
      const sign = Math.sign(number);
      const [x, y] = [at % cols, Math.floor(at / cols)];
      const left = sign > 0 ? y : rows - 1 - y;
      let isFree = true;
      for (let row = y - sign; isFree && row >= 0 && row < rows; row -= sign) {
        for (let col = Math.max(0, x - 1); col <= Math.min(cols - 1, x + 1); col++) if (numbers[row * cols + col]! * sign === -PAWN) isFree = false;
      }
      sum += sign * (100 + (isFree ? 260 : 60) / (left + 1));
    }
    return sum;
  };
  const light = goal === 'mate' ? chess : pawns;
  return (numbers, side) => (side === 0 ? light(numbers) : -light(numbers));
}
