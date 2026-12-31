// The rules: in turn everybody takes a few marbles from one row, and the last marble decides.
import { other, type Rules, type Side } from '../kit/match/rules.ts';

export interface Table {
  /** So many marbles still lie in every row. */
  rows: number[];
  turn: Side;
}
export interface Take {
  row: number;
  take: number;
}
export interface Game {
  /** So many may be taken at once, at most. */
  most: number;
  /** What becomes of whoever takes the last marble. */
  last: 'loses' | 'wins';
}

export const sumOf = (rows: readonly number[]) => rows.reduce((sum, count) => sum + count, 0);

/**
 * Whether the side that has to move loses against somebody who never makes a mistake. This is the old
 * trick of the game: leave the other one a row of 1, 5, 9, 13 … when three may be taken. With several
 * rows, what is left over in each of them is added without carrying, as Zero and One would do it.
 */
export function isLost(rows: readonly number[], { most, last }: Game): boolean {
  const rest = rows.map((count) => count % (most + 1));
  const sum = rest.reduce((all, count) => all ^ count, 0);
  return last === 'loses' && rest.every((count) => count < 2) ? sum === 1 : sum === 0;
}

export const marbleRules = (game: Game): Rules<Table, Take> => ({
  turn: ({ turn }) => turn,
  moves: ({ rows }) => rows.flatMap((count, row) => Array.from({ length: Math.min(count, game.most) }, (_, i) => ({ row, take: i + 1 }))),
  play: ({ rows, turn }, { row, take }) => ({ rows: rows.map((count, i) => (i === row ? count - take : count)), turn: other(turn) }),
  outcome: ({ rows, turn }) => (sumOf(rows) > 0 ? null : game.last === 'wins' ? other(turn) : turn),
  // A careless friend sees nothing in the marbles. The others look ahead, down to the last one.
  judge: () => 0,
  // The order of the rows makes no difference, which saves the search a lot of work.
  key: ({ rows, turn }) => `${[...rows].sort((a, b) => a - b).join()} ${turn}`,
});
