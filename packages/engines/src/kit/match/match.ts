// The course of a match, without a screen: what was played, taking back, who has won, and what is reported.
import { other, type Outcome, type Rules, type Side } from './rules.ts';

/** Who plays the other side: the character on the screen, or somebody beside the child. */
export type Partner = 'friend' | 'beside';

export interface Track<State, Move> {
  /** All positions, the present one last. */
  states: readonly State[];
  /** `moves[i]` led from `states[i]` to `states[i + 1]`. */
  moves: readonly Move[];
  /** Goes up when the match starts again. */
  run: number;
}

export const beginning = <State, Move>(start: State, run = 0): Track<State, Move> => ({ states: [start], moves: [], run });
export const now = <State>({ states }: Pick<Track<State, unknown>, 'states'>): State => states.at(-1)!;

export const forward = <State, Move>(rules: Rules<State, Move>, track: Track<State, Move>, move: Move): Track<State, Move> => ({
  ...track,
  states: [...track.states, rules.play(now(track), move)],
  moves: [...track.moves, move],
});

/**
 * Takes back the last move of the child together with whatever the friend answered, or simply the last
 * move when two children play (`child` is null then). Returns null when there is nothing to take back.
 */
export function backward<State, Move>(rules: Rules<State, Move>, track: Track<State, Move>, child: Side | null): Track<State, Move> | null {
  let index = track.states.length - 2;
  while (index >= 0 && child !== null && rules.turn(track.states[index]!) !== child) index--;
  return index < 0 ? null : { ...track, states: track.states.slice(0, index + 1), moves: track.moves.slice(0, index) };
}

/** How often each position came up, by its key. */
export function timesSeen<State>(rules: Rules<State, any>, states: readonly State[]): Map<string, number> {
  const seen = new Map<string, number>();
  if (rules.key) for (const state of states) seen.set(rules.key(state), (seen.get(rules.key(state)) ?? 0) + 1);
  return seen;
}

/** The outcome of the rules. A position that comes for the third time is a draw, and so is one in which nobody can move. */
export function verdict<State, Move>(rules: Rules<State, Move>, track: Track<State, Move>): Outcome {
  const state = now(track);
  const outcome = rules.outcome(state);
  if (outcome !== null) return outcome;
  const isAgain = rules.key !== undefined && timesSeen(rules, track.states).get(rules.key(state))! >= 3;
  return isAgain || rules.moves(state).length === 0 ? 'draw' : null;
}

export type Result = 'won' | 'lost' | 'draw';
export const resultFor = (outcome: Outcome, child: Side): Result | null =>
  outcome === null ? null : outcome === 'draw' ? 'draw' : outcome === other(child) ? 'lost' : 'won';

export interface Report {
  question: 'played' | 'not-lost' | 'won';
  correct: boolean;
}

/**
 * Three questions about a match: finishing it is always right, a draw is good, a win is best. Two
 * children who played together did everything right. `isDrawBest`: nobody can win against this friend.
 */
export function reportsOf(result: Result, partner: Partner, isDrawBest = false): Report[] {
  const isShared = partner === 'beside';
  return [
    { question: 'played', correct: true },
    { question: 'not-lost', correct: isShared || result !== 'lost' },
    { question: 'won', correct: isShared || result === 'won' || (isDrawBest && result === 'draw') },
  ];
}

/** A number of its own for every move of every match, so that chance is the same whenever this move comes again. */
export function seedFor(seed: number, run: number, ply: number): number {
  let mixed = Math.imul(seed ^ (run * 0x9e3779b1), 0x85ebca6b) ^ Math.imul(ply + 1, 0xc2b2ae35);
  mixed = Math.imul(mixed ^ (mixed >>> 15), 0x2c1b3c6d);
  return (mixed ^ (mixed >>> 13)) >>> 0;
}
