// The rules of chess, complete, and those of the battle of the pawns, which is chess with another goal.
import { other, type Outcome, type Rules, type Side } from '../kit/match/rules.ts';
import {
  BISHOP, boardOf, EMPTY, isGuarded, KING, KNIGHT, letterOf, numbersOf, PAWN, QUEEN, ROOK, setCell, sideOf, waysOf, type Board, type Cells, type Kind, type Numbers,
} from './board.ts';
import { judgeOf } from './judge.ts';

export interface ChessState {
  cells: Cells;
  turn: Side;
  /** Who may still castle, and to which side: letters of `KQkq`, as chess players write it. */
  castle: string;
  /** The place that a pawn has just jumped over, when another pawn could take it there. Otherwise -1. */
  jumped: number;
  /** Moves of either side since something was taken or a pawn moved. */
  quiet: number;
  /** Everything that was taken, in this order. */
  taken: string;
  /** Where the last move took something, or -1. In passing that is beside the pawn. */
  took: number;
}

export type Promotion = Extract<Kind, 'queen' | 'rook' | 'bishop' | 'knight'>;
export const PROMOTIONS: readonly Promotion[] = ['queen', 'rook', 'bishop', 'knight'];
export interface ChessMove {
  from: number;
  to: number;
  /** Only for a pawn on the last row. */
  becomes?: Promotion;
}

export interface Game {
  cols: number;
  rows: number;
  /** `mate`: chess. `cross`: whoever has a pawn on the other side first has won. */
  goal: 'mate' | 'cross';
  /** From its first place a pawn may go two steps. */
  jumps: boolean;
}
export const CHESS: Game = { cols: 8, rows: 8, goal: 'mate', jumps: true };

export interface ChessRules extends Rules<ChessState, ChessMove> {
  game: Game;
  board: Board;
  /** Where the king stands that is attacked now, or -1. */
  inCheck(state: ChessState): number;
}

/** Why nobody has won. */
export type DrawReason = 'stuck' | 'few' | 'long' | 'again';

/** What is known about a position. It is asked for again and again, so it is kept as long as the position. */
interface Facts {
  numbers: Numbers;
  moves: ChessMove[];
  king: number;
  isCheck: boolean;
}

const WORTH = [0, 1, 3, 3, 5, 9, 0];
/** The places of king and rook for each way of castling: from, to, and what has to be empty. */
const CASTLING: Record<string, { king: readonly [number, number]; rook: readonly [number, number]; empty: readonly number[] }> = {
  K: { king: [60, 62], rook: [63, 61], empty: [61, 62] },
  Q: { king: [60, 58], rook: [56, 59], empty: [59, 58, 57] },
  k: { king: [4, 6], rook: [7, 5], empty: [5, 6] },
  q: { king: [4, 2], rook: [0, 3], empty: [3, 2, 1] },
};
/** Whoever moves from one of these places, or takes there, ends these ways of castling. */
const ENDS: Record<number, string> = { 60: 'KQ', 63: 'K', 56: 'Q', 4: 'kq', 7: 'k', 0: 'q' };

const without = (castle: string, at: number) => (castle !== '' && ENDS[at] ? [...castle].filter((letter) => !ENDS[at]!.includes(letter)).join('') : castle);
/** How the rook goes along when a king goes two places to the side: from, to. */
export const rookOf = (piece: string, { from, to }: ChessMove) =>
  Math.abs(to - from) === 2 && piece.toUpperCase() === 'K' ? Object.values(CASTLING).find(({ king }) => king[0] === from && king[1] === to)?.rook : undefined;

export function chessRules(game: Game): ChessRules {
  const { cols, rows, goal, jumps } = game;
  const board = boardOf(cols, rows);
  const known = new WeakMap<ChessState, Facts>();
  const ahead: Record<Side, number> = { 0: -cols, 1: cols };
  const lastRow: Record<Side, number> = { 0: 0, 1: rows - 1 };
  const firstRow: Record<Side, number> = { 0: rows - 2, 1: 1 };
  const rowOf = (at: number) => Math.floor(at / cols);
  const judge = judgeOf(game);

  function facts(state: ChessState): Facts {
    const before = known.get(state);
    if (before) return before;
    const { turn, jumped } = state;
    const numbers = numbersOf(state.cells);
    const sign = turn === 0 ? 1 : -1;
    const enemy = other(turn);
    const king = numbers.indexOf(KING * sign);
    const isCheck = king >= 0 && isGuarded(board, numbers, king, enemy);

    /** Pieces that stand between their king and somebody who looks at it. */
    let pinned: Set<number> | null = null;
    if (king >= 0) {
      for (let way = 0; way < 8; way++) {
        let own = -1;
        for (const at of board.rays[king]![way]!) {
          const piece = numbers[at]! * sign;
          if (piece === 0) continue;
          if (piece > 0) {
            if (own >= 0) break;
            own = at;
          } else {
            if (own >= 0 && (piece === -QUEEN || piece === (way < 4 ? -ROOK : -BISHOP))) (pinned ??= new Set()).add(own);
            break;
          }
        }
      }
    }
    /** Tries a move out and looks whether the own king is safe afterwards. */
    const isSafe = (from: number, to: number, victim: number) => {
      const [piece, taken] = [numbers[from]!, numbers[victim]!];
      numbers[victim] = 0;
      numbers[from] = 0;
      const there = numbers[to]!;
      numbers[to] = piece;
      const safe = !isGuarded(board, numbers, from === king ? to : king, enemy);
      numbers[to] = there;
      numbers[from] = piece;
      numbers[victim] = taken;
      return safe;
    };

    const loud: { move: ChessMove; score: number }[] = [];
    const calm: ChessMove[] = [];
    const add = (from: number, to: number, victim = to) => {
      const piece = numbers[from]! * sign;
      if (king >= 0 && (isCheck || from === king || victim !== to || pinned?.has(from)) && !isSafe(from, to, victim)) return;
      const prize = WORTH[Math.abs(numbers[victim]!)]!;
      if (piece === PAWN && rowOf(to) === lastRow[turn] && goal === 'mate') {
        for (const becomes of PROMOTIONS) loud.push({ move: { from, to, becomes }, score: prize * 10 + (becomes === 'queen' ? 90 : -5) });
      } else if (prize > 0) loud.push({ move: { from, to }, score: prize * 10 - WORTH[piece]! });
      else calm.push({ from, to });
    };
    for (let from = 0; from < board.size; from++) {
      const piece = numbers[from]! * sign;
      if (piece <= 0) continue;
      if (piece === PAWN) {
        const next = from + ahead[turn];
        if (numbers[next] === 0) {
          add(from, next);
          if (jumps && rowOf(from) === firstRow[turn] && numbers[next + ahead[turn]] === 0) add(from, next + ahead[turn]);
        }
        for (const to of board.takes[turn][from]!) {
          if (numbers[to]! * sign < 0) add(from, to);
          else if (to === jumped) add(from, to, to - ahead[turn]);
        }
      } else if (piece === KNIGHT || piece === KING) {
        for (const to of (piece === KNIGHT ? board.knight : board.king)[from]!) if (numbers[to]! * sign <= 0) add(from, to);
      } else {
        const [first, last] = waysOf(piece);
        for (let way = first; way < last; way++) {
          for (const to of board.rays[from]![way]!) {
            const there = numbers[to]! * sign;
            if (there <= 0) add(from, to);
            if (there !== 0) break;
          }
        }
      }
    }
    if (!isCheck && state.castle !== '') {
      for (const letter of state.castle) {
        if (sideOf(letter) !== turn) continue;
        const { king: [from, to], empty } = CASTLING[letter]!;
        // The king passes the first place and stops at the second one. Only the rook may pass a guarded one.
        if (empty.every((at) => numbers[at] === 0) && empty.slice(0, 2).every((at) => !isGuarded(board, numbers, at, enemy))) calm.unshift({ from, to });
      }
    }
    // The most worth for the least risk comes first: it makes the friend much quicker.
    loud.sort((a, b) => b.score - a.score);
    const found: Facts = { numbers, moves: [...loud.map(({ move }) => move), ...calm], king, isCheck };
    known.set(state, found);
    return found;
  }

  const rules: ChessRules = {
    game,
    board,
    turn: ({ turn }) => turn,
    moves: (state) => (hasCrossed(state) === null ? facts(state).moves : []),
    inCheck: (state) => {
      const { isCheck, king } = facts(state);
      return isCheck ? king : -1;
    },
    play(state, move) {
      const { from, to, becomes } = move;
      const { cells, turn } = state;
      const piece = cells[from]!;
      const isPawn = piece.toUpperCase() === 'P';
      const isPassing = isPawn && to === state.jumped && (to - from) % cols !== 0;
      const victim = isPassing ? to - ahead[turn] : to;
      const taken = cells[victim]!;
      let next = setCell(cells, from, EMPTY);
      if (isPassing) next = setCell(next, victim, EMPTY);
      next = setCell(next, to, becomes ? letterOf(becomes, turn) : piece);
      const rook = rookOf(piece, move);
      if (rook) next = setCell(setCell(next, rook[0], EMPTY), rook[1], letterOf('rook', turn));
      // Whoever stands beside a pawn that jumped may take it as if it had gone one step.
      const over = isPawn && Math.abs(to - from) === 2 * cols ? from + ahead[turn] : -1;
      const pawn = letterOf('pawn', other(turn));
      const isSeen = over >= 0 && board.takes[turn][over]!.some((at) => cells[at] === pawn);
      return {
        cells: next,
        turn: other(turn),
        castle: without(without(state.castle, from), to),
        jumped: isSeen ? over : -1,
        quiet: isPawn || taken !== EMPTY ? 0 : state.quiet + 1,
        taken: taken === EMPTY ? state.taken : state.taken + taken,
        took: taken === EMPTY ? -1 : victim,
      };
    },
    outcome(state): Outcome {
      const crossed = hasCrossed(state);
      if (crossed !== null) return crossed;
      const { moves, isCheck } = facts(state);
      if (moves.length === 0) return isCheck ? other(state.turn) : 'draw';
      return state.quiet >= 100 || (goal === 'mate' && isTooFew(state.cells)) ? 'draw' : null;
    },
    judge: (state, side) => judge(facts(state).numbers, side),
    // A pawn that could be taken in passing makes a difference only when somebody may really do it.
    key(state) {
      const { cells, turn, castle, jumped } = state;
      const canPass = jumped >= 0 && facts(state).moves.some(({ from, to }) => to === jumped && Math.abs(facts(state).numbers[from]!) === PAWN);
      return `${cells}${turn}${castle}${canPass ? jumped : ''}`;
    },
    isLoud: ({ cells }, { to, becomes }) => cells[to] !== EMPTY || becomes === 'queen',
  };

  /** Who has a pawn on the other side, where that is the goal. Only the last move can have brought it there. */
  function hasCrossed({ cells, turn }: ChessState): Side | null {
    if (goal !== 'cross') return null;
    const mover = other(turn);
    const start = lastRow[mover] * cols;
    return cells.slice(start, start + cols).includes(letterOf('pawn', mover)) ? mover : null;
  }
  return rules;
}

/** Nobody can give mate any more: a lonely king against a king with at most one knight or bishop, or bishops that all stand on the same colour. */
export function isTooFew(cells: Cells): boolean {
  let knights = 0;
  const colours = new Set<number>();
  let bishops = 0;
  for (let at = 0; at < cells.length; at++) {
    const letter = cells[at]!.toUpperCase();
    if (letter === EMPTY || letter === 'K') continue;
    if (letter === 'N') knights++;
    else if (letter === 'B') {
      bishops++;
      colours.add((at + Math.floor(at / 8)) % 2);
    } else return false;
  }
  return knights === 0 ? colours.size <= 1 : knights === 1 && bishops === 0;
}

/** Why a match has ended without a winner. */
export function drawReason(rules: ChessRules, state: ChessState): DrawReason {
  if (rules.moves(state).length === 0) return 'stuck';
  if (rules.game.goal === 'mate' && isTooFew(state.cells)) return 'few';
  return state.quiet >= 100 ? 'long' : 'again';
}
