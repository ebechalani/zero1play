// Oware, the seed game of West Africa, on boards of any width. The pits are counted counter-clockwise:
// first those of side 0, from its left to its right, then those of side 1, from its own left to its right.
//
// Where the known rules differ, we follow the tournament rules (abapa): a move that would take everything
// the other side has is allowed, but takes nothing; and when the seeds only go round, the match ends and
// everybody keeps the seeds on their own side.
import { other, type Rules, type Side } from '../kit/match/rules.ts';

export interface Game {
  /** Pits on each side. */
  cols: number;
  /** After the last pit, those before it are harvested as well when they also hold two or three. */
  chain: boolean;
}

export interface Board {
  pits: readonly number[];
  /** What each side has harvested. */
  stores: readonly [number, number];
  turn: Side;
  /** So many moves in a row nobody has harvested anything. */
  quiet: number;
}

/** What happens in one move. */
export interface Sowing {
  /** The pits that get a seed, one after the other. */
  path: number[];
  /** The pits that are harvested, the last one first. */
  taken: number[];
  /** It would have been a harvest, but nothing would stay for the other side. */
  isSpared: boolean;
  /** The match is over, and what lay in the pits went to its side. */
  isGathered: boolean;
  after: Board;
}

export const sideOf = (pit: number, cols: number): Side => (pit < cols ? 0 : 1);
export const sum = (numbers: readonly number[]) => numbers.reduce((all, number) => all + number, 0);
export const startOf = ({ cols }: Game, seeds: number, turn: Side): Board => ({ pits: Array<number>(2 * cols).fill(seeds), stores: [0, 0], turn, quiet: 0 });

/** With few seeds left they only go round and round, so nobody has to wait long then. */
const patience = (left: number, cols: number) => cols + left;

/** So many seeds are more than half of them. */
export const enough = ({ pits, stores }: Board) => Math.floor((sum(pits) + sum(stores)) / 2) + 1;

const rowOf = (pits: readonly number[], side: Side, cols: number) => pits.slice(side * cols, (side + 1) * cols);
const isRipe = (seeds: number) => seeds === 2 || seeds === 3;

/** One seed for every pit that follows. Whoever comes round leaves out the pit where the seeds came from. */
export function pathFrom(pits: readonly number[], pit: number): number[] {
  const path: number[] = [];
  for (let left = pits[pit]!, at = pit; left > 0; left--) {
    at = (at + 1) % pits.length;
    if (at === pit) at = (at + 1) % pits.length;
    path.push(at);
  }
  return path;
}

/** Whether a move is allowed: an own pit with seeds, and when the other side has none left, one that brings it some. */
function isOpen({ pits, turn }: Board, pit: number, cols: number): boolean {
  if (sideOf(pit, cols) !== turn || pits[pit] === 0) return false;
  return sum(rowOf(pits, other(turn), cols)) > 0 || pits[pit]! >= (turn + 1) * cols - pit;
}
const openPits = (board: Board, cols: number) => Array.from({ length: cols }, (_, i) => board.turn * cols + i).filter((pit) => isOpen(board, pit, cols));

export function sow(board: Board, pit: number, { cols, chain }: Game): Sowing {
  const { turn, stores } = board;
  if (!isOpen(board, pit, cols)) throw new Error(`Pit ${pit} cannot be sown`);
  const opponent = other(turn);
  const path = pathFrom(board.pits, pit);
  const pits = [...board.pits];
  pits[pit] = 0;
  for (const place of path) pits[place]!++;

  let taken: number[] = [];
  for (let at = path.at(-1)!; at >= 0 && sideOf(at, cols) === opponent && isRipe(pits[at]!); at--) {
    taken.push(at);
    if (!chain) break;
  }
  const isSpared = taken.length > 0 && sum(taken.map((place) => pits[place]!)) === sum(rowOf(pits, opponent, cols));
  if (isSpared) taken = [];
  const next: [number, number] = [...stores];
  for (const place of taken) {
    next[turn] += pits[place]!;
    pits[place] = 0;
  }

  const quiet = taken.length > 0 ? 0 : board.quiet + 1;
  const after: Board = { pits, stores: next, turn: opponent, quiet };
  const isGathered = quiet >= patience(sum(pits), cols) || openPits(after, cols).length === 0;
  if (!isGathered) return { path, taken, isSpared, isGathered, after };
  const kept: [number, number] = [next[0] + sum(rowOf(pits, 0, cols)), next[1] + sum(rowOf(pits, 1, cols))];
  return { path, taken, isSpared, isGathered, after: { pits: pits.map(() => 0), stores: kept, turn: opponent, quiet } };
}

/** Whoever has more than half of all seeds has won, whatever still lies on the board. */
function outcomeOf(board: Board): Side | 'draw' | null {
  const [ring, bar] = board.stores;
  const need = enough(board);
  if (ring >= need) return 0;
  if (bar >= need) return 1;
  return sum(board.pits) === 0 ? 'draw' : null;
}

/** A harvest is two seeds or more. */
const SEED = 50;

export const seedRules = (game: Game): Rules<Board, number> => {
  const { cols } = game;
  const harvest = (board: Board, pit: number) => sow(board, pit, game).taken.length;
  return {
    turn: ({ turn }) => turn,
    moves: (board) => {
      if (outcomeOf(board) !== null) return [];
      return openPits(board, cols)
        .map((pit) => ({ pit, taken: harvest(board, pit) }))
        .sort((a, b) => b.taken - a.taken)
        .map(({ pit }) => pit);
    },
    play: (board, pit) => sow(board, pit, game).after,
    outcome: outcomeOf,
    // Seeds on the own side are worth a little: at the end they often stay there.
    judge: ({ pits, stores }, side) => {
      const [own, others] = [side, other(side)].map((one) => stores[one]! * SEED + sum(rowOf(pits, one as Side, cols)) * 4);
      return own! - others!;
    },
    // The quiet moves belong to it, so coming back to a position is not a draw: the seeds are counted.
    key: ({ pits, stores, turn, quiet }) => `${pits.join()} ${stores.join()} ${turn} ${quiet}`,
    isLoud: (board, pit) => harvest(board, pit) > 0,
  };
};
