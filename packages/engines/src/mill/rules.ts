// The rules of the mill. Closing a mill and taking a piece are two moves of the same side, so everybody sees both.
import { other, type Outcome, type Rules, type Side } from '../kit/match/rules.ts';
import type { Board } from './board.ts';

export const EMPTY = '.';

/** Put a new piece, slide one, or take one of the other side. */
export type MillMove = { to: number; from?: number } | { take: number };

export interface MillState {
  /** One letter for each place: `0`, `1`, or `.` for an empty one. */
  cells: string;
  turn: Side;
  /** Pieces that still wait beside the board. */
  hand: readonly [number, number];
  /** Whoever moved last has closed a mill. With six or nine pieces the same side then takes one. */
  isMill: boolean;
  /** Moves of both sides since the last mill, after all pieces were put. */
  quiet: number;
}

/** So many moves without a mill are a draw. */
export const QUIET_END = 50;

export interface MillRules extends Rules<MillState, MillMove> {
  board: Board;
  /** Pieces of a side on the board. */
  count(state: MillState, side: Side): number;
  /** All are put and only three are left: they may jump to any empty place. */
  canFly(state: MillState, side: Side): boolean;
  /** The mills of the side that lies on a place, by their places. */
  millsAt(cells: string, at: number): number[][];
  /** Lines with two pieces of a side and a gap that it could fill. */
  almost(state: MillState): { mill: readonly number[]; side: Side }[];
  /** Why the match is over, or null. */
  reason(state: MillState): 'mill' | 'few' | 'stuck' | 'long' | null;
}

const placed = (cells: string, at: number, piece: string) => cells.slice(0, at) + piece + cells.slice(at + 1);
const isPut = (move: MillMove): move is { to: number; from?: number } => 'to' in move;
export const placeOf = (move: MillMove): number => (isPut(move) ? move.to : move.take);
export const startOf = ({ men, places }: Board, turn: Side): MillState => ({ cells: EMPTY.repeat(places.length), turn, hand: [men, men], isMill: false, quiet: 0 });

export interface MillOptions {
  /** With only three pieces left, a side may jump. */
  flies?: boolean;
  /** Nobody may begin in the middle. On the smallest board whoever does can always win. */
  lid?: boolean;
}

export function millRules(board: Board, { flies = false, lid = false }: MillOptions = {}): MillRules {
  const { men, near, mates, mills } = board;
  const takes = board.name !== 'three';
  /** The places with the most ways are the best to begin with. */
  const order = board.places.map((_, at) => at).sort((a, b) => near[b]!.length - near[a]!.length);

  const isEmpty = ({ hand }: MillState) => hand[0] === men && hand[1] === men;
  const countOf = (cells: string, side: Side) => {
    let count = 0;
    for (const cell of cells) if (cell === String(side)) count++;
    return count;
  };
  /** Whether a piece of a side makes a mill on a place, when it comes from another one. */
  const closes = (cells: string, at: number, piece: string, from = -1) => mates[at]!.some(([a, b]) => a !== from && b !== from && cells[a] === piece && cells[b] === piece);
  const canFly = ({ cells, hand }: MillState, side: Side) => flies && hand[side] === 0 && countOf(cells, side) === 3;

  const takesOf = ({ cells, turn }: MillState): MillMove[] => {
    const theirs = String(other(turn));
    const all = order.filter((at) => cells[at] === theirs);
    const free = all.filter((at) => !closes(cells, at, theirs));
    return (free.length > 0 ? free : all).map((take) => ({ take }));
  };
  /** Where the lid lies as long as the board is empty. */
  const covered = lid ? order[0]! : -1;
  const steps = (state: MillState): { to: number; from?: number }[] => {
    const { cells, turn, hand } = state;
    if (hand[turn] > 0) return order.filter((at) => cells[at] === EMPTY && !(at === covered && isEmpty(state))).map((to) => ({ to }));
    const isFree = canFly(state, turn);
    const list: { to: number; from: number }[] = [];
    for (const from of order) {
      if (cells[from] !== String(turn)) continue;
      for (const to of isFree ? order : near[from]!) if (cells[to] === EMPTY) list.push({ from, to });
    }
    return list;
  };
  /** Mills first, then whatever spoils one. */
  const sorted = ({ cells, turn }: MillState, list: { to: number; from?: number }[]) => {
    const [mine, theirs] = [String(turn), String(other(turn))];
    const [best, good, rest]: MillMove[][] = [[], [], []];
    for (const move of list) (closes(cells, move.to, mine, move.from) ? best! : closes(cells, move.to, theirs) ? good! : rest!).push(move);
    return [...best!, ...good!, ...rest!];
  };
  const isStuck = (state: MillState) => {
    const { cells, turn, hand } = state;
    if (hand[turn] > 0 || canFly(state, turn)) return false;
    for (let at = 0; at < cells.length; at++) if (cells[at] === String(turn) && near[at]!.some((to) => cells[to] === EMPTY)) return false;
    return true;
  };
  const reason: MillRules['reason'] = (state) => {
    const { cells, turn, hand, isMill, quiet } = state;
    if (isMill) return takes ? null : 'mill';
    if (takes && countOf(cells, turn) + hand[turn] < 3) return 'few';
    if (isStuck(state)) return 'stuck';
    return quiet >= QUIET_END ? 'long' : null;
  };

  /** The gap of a line in which two pieces of a side lie, or -1. */
  const gapIn = (cells: string, mill: readonly number[], piece: string) => {
    let [count, gap] = [0, -1];
    for (const at of mill) {
      if (cells[at] === piece) count++;
      else if (cells[at] === EMPTY) gap = at;
    }
    return count === 2 ? gap : -1;
  };
  /** Somebody of the side can still come into the gap. */
  const canFill = (state: MillState, mill: readonly number[], gap: number, side: Side) =>
    state.hand[side] > 0 || canFly(state, side) || near[gap]!.some((at) => state.cells[at] === String(side) && !mill.includes(at));

  return {
    board,
    almost: (state) => ([0, 1] as const).flatMap((side) => mills.filter((mill) => {
      const gap = gapIn(state.cells, mill, String(side));
      return gap >= 0 && canFill(state, mill, gap, side);
    }).map((mill) => ({ mill, side }))),
    count: ({ cells }, side) => countOf(cells, side),
    canFly,
    reason,
    millsAt: (cells, at) => (cells[at] === EMPTY ? [] : mates[at]!.filter(([a, b]) => cells[a] === cells[at] && cells[b] === cells[at]).map(([a, b]) => [a, at, b].sort((one, two) => one - two))),
    turn: ({ turn }) => turn,
    moves: (state) => (state.isMill ? (takes ? takesOf(state) : []) : sorted(state, steps(state))),
    play(state, move) {
      const { cells, turn, hand, quiet } = state;
      if (!isPut(move)) return { cells: placed(cells, move.take, EMPTY), turn: other(turn), hand, isMill: false, quiet: 0 };
      const isNew = move.from === undefined;
      const after = placed(isNew ? cells : placed(cells, move.from!, EMPTY), move.to, String(turn));
      const isMill = closes(after, move.to, String(turn));
      const rest: [number, number] = [hand[0], hand[1]];
      if (isNew) rest[turn]--;
      return { cells: after, turn: isMill && takes ? turn : other(turn), hand: rest, isMill, quiet: isNew || isMill ? 0 : quiet + 1 };
    },
    outcome(state): Outcome {
      const why = reason(state);
      return why === null ? null : why === 'long' ? 'draw' : other(state.turn);
    },
    judge(state, side) {
      const { cells, turn, hand, isMill } = state;
      const score = [0, 0];
      for (const mine of [0, 1] as const) {
        const own = String(mine);
        let sum = 100 * (countOf(cells, mine) + hand[mine]);
        for (const mill of mills) {
          if (mill.every((at) => cells[at] === own)) sum += 12;
          const gap = gapIn(cells, mill, own);
          if (gap >= 0) sum += canFill(state, mill, gap, mine) ? 28 : 8;
        }
        for (let at = 0; at < cells.length; at++) {
          if (cells[at] !== own) continue;
          sum += near[at]!.length;
          for (const to of near[at]!) if (cells[to] === EMPTY) sum += 3;
        }
        score[mine] = sum;
      }
      // Somebody who has a mill is about to take a piece.
      if (isMill && takes) score[turn]! += 90;
      return score[side]! - score[other(side)]!;
    },
    key: ({ cells, turn, hand, isMill }) => `${cells}${turn}${hand.join()}${isMill ? 'x' : ''}`,
    isLoud: ({ cells, turn, isMill }, move) => isMill || (isPut(move) && closes(cells, move.to, String(turn), move.from)),
  };
}
