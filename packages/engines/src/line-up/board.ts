// The rules of all games in which a row wins. The same board serves noughts and crosses and four in a row.
import { other, type Rules, type Side } from '../kit/match/rules.ts';

export interface Shape {
  cols: number;
  rows: number;
  /** So many in a row win. */
  need: number;
  /** Pieces fall down their column, and a move is a column. Otherwise a move is a place. */
  falls: boolean;
}

export interface LineState {
  /** One letter for each place, row by row from the upper left: `0`, `1`, or `.` for an empty one. */
  cells: string;
  turn: Side;
  /** Where the last piece lies. */
  last: number | null;
}

export const EMPTY = '.';
export const startOf = ({ cols, rows }: Shape, turn: Side): LineState => ({ cells: EMPTY.repeat(cols * rows), turn, last: null });

/** Every stretch of `need` places in a row, a column or a slope. */
export function linesOf({ cols, rows, need }: Shape): number[][] {
  const lines: number[][] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]] as const) {
        const [endX, endY] = [x + dx * (need - 1), y + dy * (need - 1)];
        if (endX < 0 || endX >= cols || endY >= rows) continue;
        lines.push(Array.from({ length: need }, (_, i) => (y + dy * i) * cols + x + dx * i));
      }
    }
  }
  return lines;
}

/** The worth of a line by the pieces that are still missing in it. A line with pieces of both sides is worth nothing. */
const WORTH = [0, 60, 14, 3, 0];

export interface LineRules extends Rules<LineState, number> {
  /** Where a move puts its piece, or null when it is not allowed. */
  landing(state: LineState, move: number): number | null;
  /** The places of the rows that have won, in their order. */
  winning(state: LineState): number[];
}

export function lineRules(shape: Shape): LineRules {
  const { cols, rows, need, falls } = shape;
  const lines = linesOf(shape);
  const through = Array.from({ length: cols * rows }, (_, cell) => lines.filter((line) => line.includes(cell)));
  /** The places through which most lines go are the best to begin with. */
  const order = Array.from({ length: falls ? cols : cols * rows }, (_, move) => move);
  const reach = (move: number) => (falls ? -Math.abs(move - (cols - 1) / 2) : through[move]!.length);
  order.sort((a, b) => reach(b) - reach(a));

  const landing = ({ cells }: LineState, move: number): number | null => {
    if (!falls) return cells[move] === EMPTY ? move : null;
    if (cells[move] !== EMPTY) return null;
    let cell = move;
    while (cells[cell + cols] === EMPTY) cell += cols;
    return cell;
  };
  const isFull = (cells: string, line: readonly number[]) => line.every((cell) => cells[cell] === cells[line[0]!]);
  const won = ({ cells, last }: LineState) => (last === null ? [] : through[last]!.filter((line) => isFull(cells, line)));

  const rules: LineRules = {
    turn: ({ turn }) => turn,
    moves: (state) => order.filter((move) => (falls ? state.cells[move] === EMPTY : landing(state, move) !== null)),
    play(state, move) {
      const cell = landing(state, move);
      if (cell === null) throw new Error(`No piece can go to ${move}`);
      return { cells: `${state.cells.slice(0, cell)}${state.turn}${state.cells.slice(cell + 1)}`, turn: other(state.turn), last: cell };
    },
    outcome(state) {
      if (state.last === null) return null;
      if (through[state.last]!.some((line) => isFull(state.cells, line))) return other(state.turn);
      return state.cells.includes(EMPTY) ? null : 'draw';
    },
    judge({ cells }, side) {
      let sum = 0;
      for (const line of lines) {
        let [mine, theirs] = [0, 0];
        for (const cell of line) {
          if (cells[cell] === EMPTY) continue;
          if (cells[cell] === String(side)) mine++;
          else theirs++;
        }
        if (theirs === 0 && mine > 0) sum += WORTH[need - mine]!;
        else if (mine === 0 && theirs > 0) sum -= WORTH[need - theirs]!;
      }
      return sum;
    },
    key: ({ cells, turn }) => cells + turn,
    landing,
    winning: (state) => [...new Set(won(state).flat())].sort((a, b) => a - b),
  };
  return rules;
}
