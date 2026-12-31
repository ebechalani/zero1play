// What the board games for two have in common. States and moves are plain data, so a match can be
// kept, taken back and played by a test.

/** Side 0 has the rings, side 1 the bars. */
export type Side = 0 | 1;
export type Outcome = Side | 'draw' | null;

export const other = (side: Side): Side => (side === 0 ? 1 : 0);

export interface Rules<State, Move> {
  /** Who moves now. The same side may come twice in a row, as in mancala. */
  turn(state: State): Side;
  /** Everything that is allowed. The likely good ones first, when that is easy to say: it makes the friend cleverer. */
  moves(state: State): Move[];
  /** The position after a move. Never changes the one before. */
  play(state: State, move: Move): State;
  /** Who has won, or null while the match goes on. It is over at the latest when nobody can move. */
  outcome(state: State): Outcome;
  /** How good it looks for a side, without looking ahead. 100 is a clear advantage, such as one piece more; stay below 100 000. */
  judge(state: State, side: Side): number;
  /** The same text for the same position, with whose turn it is. For games in which a position can come back: the third time it is a draw. It also saves the search a lot of work. */
  key?(state: State): string;
  /** A move that changes a lot, such as a capture. The search follows these to their end instead of stopping in the middle of an exchange. */
  isLoud?(state: State, move: Move): boolean;
}

/** Moves are small and plain, so this is quick enough for a tap. */
export const isSameMove = (one: unknown, other: unknown): boolean => JSON.stringify(one) === JSON.stringify(other);
