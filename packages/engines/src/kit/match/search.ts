// How the friend finds its moves: alpha-beta, deeper and deeper. It is limited by the number of
// positions it looks at and never by time, so the same friend plays on every computer.
import type { Rng } from '@zero1/core';
import type { Rules, Side } from './rules.ts';

export interface Strength {
  /** So many positions it looks at for one move, at most. */
  positions: number;
  /** So many moves it looks ahead, at most. */
  depth: number;
  /** How often, from 0 to 1, it only plays what looks nice and overlooks what happens next, even its own win. */
  overlooks: number;
  /** Moves that are worse by this much are as good to it as the best one. Keeps matches from being all the same. 100 is a clear advantage. */
  variety: number;
}

/** Good starting points. A game changes what it needs: `{ ...FRIENDS.strong, positions: 30_000 }`. */
export const FRIENDS = {
  careless: { positions: 400, depth: 2, overlooks: 0.85, variety: 15 },
  attentive: { positions: 2500, depth: 4, overlooks: 0.22, variety: 8 },
  strong: { positions: 15_000, depth: 40, overlooks: 0, variety: 2 },
} satisfies Record<string, Strength>;
export type FriendName = keyof typeof FRIENDS;

/** With every match of an activity the friend looks a little more closely. */
export const growing = (strength: Strength, roundIndex: number, roundCount: number): Strength => ({
  ...strength,
  overlooks: strength.overlooks * (1 - (0.35 * roundIndex) / Math.max(1, roundCount - 1)),
});

/** After every match that the child has lost and plays again, the friend overlooks more. One that never overlooks anything stays as it is. */
export const kinder = (strength: Strength, losses: number): Strength => (strength.overlooks === 0 ? strength : { ...strength, overlooks: 1 - (1 - strength.overlooks) * 0.5 ** losses });

export interface Thought<Move> {
  move: Move;
  /** From the view of the side that moves. */
  score: number;
  positions: number;
}

/** A win now. One that comes later is worth a little less. */
const WIN = 1_000_000;
const isDecided = (score: number) => Math.abs(score) > WIN / 2;
/** Captures are followed so many moves further. */
const LOUD_DEPTH = 8;
/** After so many positions somebody else may use the processor. */
const PORTION = 50;

interface Memory {
  /** Infinite when every line below was followed to the end of the match. */
  depth: number;
  score: number;
  kind: 'exact' | 'at-least' | 'at-most';
  best: number;
}

/**
 * Finds a move for the side whose turn it is. It pauses after every small portion of work: go on with
 * `next()`, as `ponder` does between two pictures of the screen, or use `bestMove`. `seen` tells how
 * often positions came up in this match, by their key. Without `rng` there is no chance in it: of several
 * equally good moves it takes the one that looks best, as somebody does who gives advice.
 */
export function* think<State, Move>(rules: Rules<State, Move>, state: State, strength: Strength, rng: Rng | null, seen?: ReadonlyMap<string, number>): Generator<void, Thought<Move>> {
  const moves = rules.moves(state);
  if (moves.length === 0) throw new Error('No move is possible');
  if (moves.length === 1) return { move: moves[0]!, score: 0, positions: 0 };
  if (rng && rng.next() < strength.overlooks) return daydream(rules, state, moves.slice(0, strength.positions), rng);

  const me = rules.turn(state);
  const memory = new Map<string, Memory>();
  let positions = 0;
  let isTired = false;
  /** Some line was not followed to its end, so looking deeper can still change something. */
  let isCut = false;

  /** The worth of a position for the side that moves in it. */
  function* look(state: State, depth: number, ply: number, alpha: number, beta: number): Generator<void, number> {
    if (positions >= strength.positions) {
      isTired = true;
      return 0;
    }
    if (++positions % PORTION === 0) yield;
    const side = rules.turn(state);
    const outcome = rules.outcome(state);
    if (outcome !== null) return outcome === 'draw' ? 0 : outcome === side ? WIN - ply : ply - WIN;
    const key = rules.key?.(state);
    if (key !== undefined && (seen?.get(key) ?? 0) >= 2) return 0;

    const isQuiet = depth <= 0;
    let best = -Infinity;
    if (isQuiet) {
      isCut = true;
      best = rules.judge(state, side);
      if (!rules.isLoud || depth <= -LOUD_DEPTH || best >= beta) return best;
    }
    const known = key !== undefined && !isQuiet ? memory.get(key) : undefined;
    if (known && known.depth >= depth) {
      // A win that was found elsewhere is as far away from there as it is from here.
      const score = isDecided(known.score) ? known.score - Math.sign(known.score) * ply : known.score;
      if (known.kind === 'exact' || (known.kind === 'at-least' ? score >= beta : score <= alpha)) {
        if (known.depth < Infinity) isCut = true;
        return score;
      }
    }
    const all = rules.moves(state);
    const list = isQuiet ? all.filter((move) => rules.isLoud!(state, move)) : all;
    let first = known?.best ?? 0;
    if (first >= list.length) first = 0;
    let chosen = first;
    let low = Math.max(alpha, best);
    const wasCut = isCut;
    isCut = isQuiet;
    for (let i = 0; i < list.length; i++) {
      // What was best before comes first, then the others in their order.
      const index = i === 0 ? first : i <= first ? i - 1 : i;
      const score = yield* reply(rules.play(state, list[index]!), side, depth - 1, ply + 1, low, beta);
      if (isTired) return 0;
      if (score > best) [best, chosen] = [score, index];
      low = Math.max(low, best);
      if (low >= beta) break;
    }
    if (key !== undefined && !isQuiet) {
      const score = isDecided(best) ? best + Math.sign(best) * ply : best;
      memory.set(key, { depth: isCut ? depth : Infinity, score, best: chosen, kind: best >= beta ? 'at-least' : best <= alpha ? 'at-most' : 'exact' });
    }
    isCut ||= wasCut;
    return best;
  }

  /** The same for the side that has just moved. It may have to move again. */
  function* reply(next: State, side: Side, depth: number, ply: number, alpha: number, beta: number): Generator<void, number> {
    return rules.turn(next) === side ? yield* look(next, depth, ply, alpha, beta) : -(yield* look(next, depth, ply, -beta, -alpha));
  }

  /** Every move with what it is worth, the best one first. */
  let ranking = moves.map((move) => ({ move, score: 0 }));
  for (let depth = 1; depth <= strength.depth; depth++) {
    isCut = false;
    const found: typeof ranking = [];
    let best = -Infinity;
    for (const { move } of ranking) {
      // Whatever is nearly as good as the best one needs its true worth as well.
      const score = yield* reply(rules.play(state, move), me, depth - 1, 1, best - strength.variety - 1, Infinity);
      if (isTired) break;
      found.push({ move, score });
      best = Math.max(best, score);
    }
    // The best one so far was looked at first, so an unfinished turn is worth something as well. Those it did
    // not come to are left out: of them we only know that they were not good enough the last time, not how bad.
    if (found.length > 0) ranking = found.sort((a, b) => b.score - a.score);
    if (isTired || !isCut || isDecided(ranking[0]!.score)) break;
  }
  const { score } = ranking[0]!;
  const margin = isDecided(score) ? 0 : strength.variety;
  const { move } = rng ? rng.pick(ranking.filter((entry) => entry.score >= score - margin)) : ranking[0]!;
  return { move, score, positions };
}

const NICEST = 0.35;
/**
 * A move of somebody whose thoughts are elsewhere. It looks nice, but its own win and the threat of the
 * other one go unnoticed.
 */
function daydream<State, Move>(rules: Rules<State, Move>, state: State, moves: Move[], rng: Rng): Thought<Move> {
  const me = rules.turn(state);
  const next = rng.shuffle(moves).map((move) => ({ move, after: rules.play(state, move) }));
  const unseen = next.filter(({ after }) => rules.outcome(after) !== me);
  const ranking = (unseen.length > 0 ? unseen : next).map(({ move, after }) => ({ move, score: rules.judge(after, me) })).sort((a, b) => b.score - a.score);
  // Often the nicest one, now and then the second or the third.
  const { move, score } = ranking.find(() => rng.next() < NICEST) ?? ranking[0]!;
  return { move, score, positions: moves.length };
}

/** The whole search at once. For tests, and for games that have time. */
export function bestMove<State, Move>(rules: Rules<State, Move>, state: State, strength: Strength, rng: Rng | null, seen?: ReadonlyMap<string, number>): Thought<Move> {
  const work = think(rules, state, strength, rng, seen);
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
  }
}

/** Milliseconds of work between two breaks, so that everything on the screen keeps moving. */
const SLICE = 6;

/** Does the work of a generator in small slices. `done` comes after `atLeast` milliseconds at the earliest. Returns how to stop it. */
export function ponder<Result>(work: Generator<void, Result>, atLeast: number, done: (result: Result) => void): () => void {
  const start = performance.now();
  const slice = () => {
    const from = performance.now();
    for (;;) {
      const step = work.next();
      if (step.done) return void (timer = setTimeout(done, Math.max(0, start + atLeast - performance.now()), step.value));
      if (performance.now() - from > SLICE) return void (timer = setTimeout(slice));
    }
  };
  let timer = setTimeout(slice);
  return () => clearTimeout(timer);
}
