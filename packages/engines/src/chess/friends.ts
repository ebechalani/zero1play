// How well the friend plays, and what it notices in time.
import type { Side } from '../kit/match/rules.ts';
import { FRIENDS, growing, type Strength } from '../kit/match/search.ts';
import { EMPTY, kindOf, letterOf, type Kind } from './board.ts';
import { WORTH } from './judge.ts';
import type { GameRound, PawnsRound } from './logic.ts';
import type { ChessMove, ChessRules, ChessState } from './rules.ts';

const STRENGTHS: Record<'pawns' | 'game', Record<GameRound['friend'], Strength>> = {
  pawns: { careless: { ...FRIENDS.careless, overlooks: 0.75 }, attentive: { ...FRIENDS.attentive, depth: 4, overlooks: 0.3 }, strong: { ...FRIENDS.strong, positions: 12_000, variety: 6 } },
  game: { careless: { ...FRIENDS.careless, variety: 25 }, attentive: { ...FRIENDS.attentive, positions: 4000, depth: 3, overlooks: 0.2, variety: 14 }, strong: { ...FRIENDS.strong, positions: 20_000, variety: 7 } },
};
export const strengthOf = ({ mode, friend }: PawnsRound | GameRound, roundIndex: number, roundCount: number) => growing(STRENGTHS[mode][friend], roundIndex, roundCount);

/** Pawns on both sides, and behind them the kings. */
export function pawnsStart({ size, kings }: Pick<PawnsRound, 'size' | 'kings'>): ChessState {
  const behind = kings || size === 8 ? 1 : 0;
  const rows = Array.from({ length: size }, (_, row) => (row === behind ? letterOf('pawn', 1) : row === size - 1 - behind ? letterOf('pawn', 0) : EMPTY).repeat(size));
  const middle = Math.floor(size / 2);
  const withKing = (row: string, side: Side) => row.slice(0, middle) + letterOf('king', side) + row.slice(middle + 1);
  if (kings) [rows[0], rows[size - 1]] = [withKing(rows[0]!, 1), withKing(rows[size - 1]!, 0)];
  return { cells: rows.join(''), turn: 0, castle: '', jumped: -1, quiet: 0, taken: '', took: -1 };
}

export interface Danger {
  /** Who could take, and who would be lost. */
  by: Kind;
  victim: Kind;
  /** The places of both after the move. */
  from: number;
  at: number;
}
const worthOf = (letter: string) => (letter === EMPTY ? 0 : WORTH[' PNBRQK'.indexOf(letter.toUpperCase())]!);
/** As much as a rook for a knight. Smaller losses belong to the game. */
const MUCH = 170;

/** The biggest loss that a move would allow: a piece that can be taken for nothing, or for much less. */
function lossAfter(rules: ChessRules, state: ChessState, move: ChessMove): { loss: number; danger: Danger | null } {
  const after = rules.play(state, move);
  const gain = worthOf(state.cells[move.to]!) + (move.becomes ? 800 : 0);
  let [loss, danger] = [0, null as Danger | null];
  for (const reply of rules.moves(after)) {
    const victim = after.cells[reply.to]!;
    if (victim === EMPTY || victim.toUpperCase() === 'P') continue;
    const hunter = after.cells[reply.from]!;
    const next = rules.play(after, reply);
    const isAnswered = rules.moves(next).some(({ to }) => to === reply.to);
    const lost = worthOf(victim) - (isAnswered ? worthOf(hunter) : 0) - gain;
    if (lost > loss) [loss, danger] = [lost, { by: kindOf(hunter), victim: kindOf(victim), from: reply.from, at: reply.to }];
  }
  return { loss, danger };
}

/** What the friend says before a move that gives a big piece away. Null when all is well, or when nothing can save it any more. */
export function dangerOf(rules: ChessRules, state: ChessState, move: ChessMove): Danger | null {
  const { loss, danger } = lossAfter(rules, state, move);
  if (loss < MUCH) return null;
  const canHelp = rules.moves(state).some((another) => lossAfter(rules, state, another).loss < loss - 100);
  return canHelp ? danger : null;
}
