import { createRng } from '@zero1/core';
import { expect, it, describe } from 'vitest';
import { lineRules, startOf, type LineState, type Shape } from '../../line-up/board.ts';
import { strengthOf } from '../../line-up/friends.ts';
import { other, type Rules, type Side } from './rules.ts';
import { bestMove, FRIENDS, kinder, ponder, think, type Strength } from './search.ts';

const THREE: Shape = { cols: 3, rows: 3, need: 3, falls: false };
const FOUR: Shape = { cols: 7, rows: 6, need: 4, falls: true };
const three = lineRules(THREE);
const four = lineRules(FOUR);
const perfect = strengthOf({ mode: 'three', friend: 'strong' } as never, 0, 1);
const seeds = Array.from({ length: 30 }, (_, i) => i + 1);
/** Plays the given moves, side 0 first. */
const after = (rules: typeof three, shape: Shape, moves: number[]) => moves.reduce<LineState>((state, move) => rules.play(state, move), startOf(shape, 0));

/** Every match that a child could play against the friend. Returns how they end for the child, side 0. */
function allMatches(state: LineState, strength: Strength, ends: Set<unknown>, known = new Set<string>()) {
  const outcome = three.outcome(state);
  if (outcome !== null) return ends.add(outcome);
  if (known.has(three.key!(state))) return;
  known.add(three.key!(state));
  if (state.turn === 1) return allMatches(three.play(state, bestMove(three, state, strength, createRng(known.size)).move), strength, ends, known);
  for (const move of three.moves(state)) allMatches(three.play(state, move), strength, ends, known);
}

describe('the friend', () => {
  it('sees a win in one move, across, upwards and on a slope', () => {
    for (const seed of seeds.slice(0, 8)) {
      expect(bestMove(three, after(three, THREE, [0, 3, 1, 4]), perfect, createRng(seed)).move).toBe(2);
      expect(bestMove(four, after(four, FOUR, [0, 6, 1, 6, 2, 5]), FRIENDS.strong, createRng(seed)).move).toBe(3);
      expect(bestMove(four, after(four, FOUR, [4, 5, 4, 5, 4, 5]), FRIENDS.strong, createRng(seed)).move).toBe(4);
      expect(bestMove(four, after(four, FOUR, [0, 1, 1, 2, 3, 2, 2, 3, 3, 6]), FRIENDS.strong, createRng(seed)).move).toBe(3);
    }
  }, 60_000);
  it('blocks a threat', () => {
    for (const seed of seeds.slice(0, 8)) {
      expect(bestMove(three, after(three, THREE, [0, 4, 1]), perfect, createRng(seed)).move).toBe(2);
      expect(bestMove(four, after(four, FOUR, [3, 0, 3, 0, 3]), FRIENDS.strong, createRng(seed)).move).toBe(3);
    }
  }, 60_000);
  it('sees every win in one move and blocks every single threat, however soon it gets tired', () => {
    const cells = '...0......0......0......1..1..10..1..10..1';
    for (const positions of [60, 200, 1000, 5000, 15_000]) expect(bestMove(four, { cells, turn: 0, last: 27 }, { ...FRIENDS.strong, positions }, null).move).toBe(6);
    const winsOf = (state: LineState, side: Side) => four.moves(state).filter((move) => four.outcome(four.play({ ...state, turn: side }, move)) === side);
    let [won, blocked] = [0, 0];
    for (let seed = 1; seed <= 400; seed++) {
      const rng = createRng(seed);
      let state = startOf(FOUR, (seed % 2) as Side);
      for (let ply = rng.int(6, 24); ply > 0 && four.outcome(state) === null; ply--) state = four.play(state, rng.pick(four.moves(state)));
      if (four.outcome(state) !== null) continue;
      const [mine, theirs] = [winsOf(state, state.turn), winsOf(state, other(state.turn))];
      if (mine.length === 0 && theirs.length !== 1) continue;
      const { move } = bestMove(four, state, { ...FRIENDS.strong, positions: rng.int(100, 1500) }, rng);
      if (mine.length > 0) won++;
      else blocked++;
      expect(mine.length > 0 ? mine : theirs, state.cells).toContain(move);
    }
    expect(Math.min(won, blocked)).toBeGreaterThan(30);
  }, 60_000);
  it('never loses three in a row at its best, whoever begins and whatever the child does', () => {
    for (const begins of [0, 1] as Side[]) {
      const ends = new Set<unknown>();
      allMatches(startOf(THREE, begins), perfect, ends);
      expect(ends).toContain('draw');
      expect(ends).not.toContain(0);
    }
  }, 60_000);
  it('plays the same for the same seed, only allowed moves, and stays below its number of positions', () => {
    for (const [rules, shape] of [[three, THREE], [four, FOUR]] as const) {
      for (const strength of [...Object.values(FRIENDS), { ...FRIENDS.strong, positions: 3 }]) {
        for (const seed of seeds.slice(0, strength.positions > 5000 ? 2 : 10)) {
          let state = startOf(shape, 0);
          for (let ply = 0; rules.outcome(state) === null; ply++) {
            const before = JSON.stringify(state);
            const thought = bestMove(rules, state, strength, createRng(seed + ply));
            expect(rules.moves(state)).toContain(thought.move);
            expect(thought.positions).toBeLessThanOrEqual(strength.positions);
            if (ply < 4) expect(bestMove(rules, state, strength, createRng(seed + ply))).toEqual(thought);
            expect(JSON.stringify(state)).toBe(before);
            state = rules.play(state, thought.move);
          }
        }
      }
    }
  }, 60_000);
  it('is a kind child when it is careless: it misses its own win and a threat often, but not always', () => {
    const wins = seeds.filter((seed) => bestMove(four, after(four, FOUR, [0, 6, 1, 6, 2, 5]), FRIENDS.careless, createRng(seed)).move === 3).length;
    const blocks = seeds.filter((seed) => bestMove(four, after(four, FOUR, [3, 0, 3, 0, 3]), FRIENDS.careless, createRng(seed)).move === 3).length;
    expect(wins).toBeGreaterThan(0);
    expect(wins).toBeLessThan(15);
    expect(blocks).toBeGreaterThan(5);
    expect(blocks).toBeLessThan(28);
  });
  it('gives advice without chance: of all good places to begin with, the one through which most rows go', () => {
    const { move, score } = bestMove(three, startOf(THREE, 0), { ...FRIENDS.strong, variety: 0 }, null);
    expect(move).toBe(4);
    expect(score).toBeCloseTo(0);
    expect(bestMove(three, after(three, THREE, [0, 4, 1]), { ...FRIENDS.strong, variety: 0 }, null).move).toBe(2);
  });
  it('is kinder after every match that the child has lost, but its best stays its best', () => {
    expect([0, 1, 2].map((losses) => kinder({ ...FRIENDS.attentive, overlooks: 0.2 }, losses).overlooks)).toEqual([expect.closeTo(0.2), expect.closeTo(0.6), expect.closeTo(0.8)]);
    expect(kinder(FRIENDS.strong, 5)).toBe(FRIENDS.strong);
  });
  it('gets better from friend to friend', () => {
    const points = (better: Strength, worse: Strength) => {
      let sum = 0;
      for (const seed of seeds.slice(0, 12)) {
        const rng = createRng(seed);
        let state = startOf(FOUR, (seed % 2) as Side);
        while (four.outcome(state) === null) state = four.play(state, bestMove(four, state, state.turn === 0 ? better : worse, rng).move);
        sum += four.outcome(state) === 0 ? 1 : four.outcome(state) === 1 ? -1 : 0;
      }
      return sum;
    };
    expect(points(FRIENDS.attentive, FRIENDS.careless)).toBeGreaterThan(5);
    expect(points({ ...FRIENDS.strong, positions: 4000 }, FRIENDS.attentive)).toBeGreaterThan(5);
  }, 60_000);
});

/** Marbles: whoever takes the last one wins. Taking exactly two gives another turn. */
interface Marbles { left: number; turn: Side }
const marbles: Rules<Marbles, number> = {
  turn: ({ turn }) => turn,
  moves: ({ left }) => [1, 2, 3].filter((n) => n <= left),
  play: ({ left, turn }, n) => ({ left: left - n, turn: n === 2 && left > 2 ? turn : other(turn) }),
  outcome: ({ left, turn }) => (left === 0 ? other(turn) : null),
  judge: () => 0,
};
/** Without any cleverness: can the side that moves force a win? */
const wins = ({ left, turn }: Marbles): boolean => marbles.moves({ left, turn }).some((n) => {
  const next = marbles.play({ left, turn }, n);
  return next.left === 0 || (next.turn === turn ? wins(next) : !wins(next));
});

/** A walk on a ring of six places: one step to either side, for ever. Side 0 likes place 3 and side 1 likes place 0. */
const ring: Rules<{ at: number; turn: Side }, number> = {
  turn: ({ turn }) => turn,
  moves: () => [1, 5],
  play: ({ at, turn }, step) => ({ at: (at + step) % 6, turn: other(turn) }),
  outcome: () => null,
  judge: ({ at }, side) => (side === 0 ? 1 : -1) * 100 * (3 - Math.abs(3 - at)),
  key: ({ at, turn }) => `${at}${turn}`,
};

describe('the search', () => {
  it('understands games in which a side moves twice', () => {
    for (let left = 2; left <= 12; left++) {
      const state: Marbles = { left, turn: 1 };
      const { move, score } = bestMove(marbles, state, { positions: 100_000, depth: 14, overlooks: 0, variety: 0 }, createRng(left));
      expect(score > 0, `${left} marbles`).toBe(wins(state));
      const next = marbles.play(state, move);
      if (wins(state)) expect(next.left === 0 || (next.turn === 1 ? wins(next) : !wins(next))).toBe(true);
    }
  });
  it('knows that a position is a draw when it comes for the third time', () => {
    const state = { at: 2, turn: 0 as Side };
    const strength = { positions: 500, depth: 1, overlooks: 0, variety: 0 };
    expect(bestMove(ring, state, strength, createRng(1))).toMatchObject({ move: 1, score: 300 });
    expect(bestMove(ring, state, strength, createRng(1), new Map([['31', 2]]))).toMatchObject({ move: 5, score: 100 });
  });
  it('follows an exchange to its end when a game tells which moves are loud', () => {
    // Taking the piece wins 100, and taking back costs 300.
    const swap: Rules<string, string> = {
      turn: (line) => (line.length % 2) as Side,
      moves: (line) => ({ 0: ['take', 'wait'], 1: ['back', 'wait'] })[line.length] ?? ['wait'],
      play: (line, move) => line + move[0],
      outcome: (line) => (line.length > 6 ? 'draw' : null),
      judge: (line, side) => (side === 0 ? 1 : -1) * (line.startsWith('tb') ? -200 : line.startsWith('t') ? 100 : 0),
    };
    const strength = { positions: 500, depth: 1, overlooks: 0, variety: 0 };
    expect(bestMove(swap, '', strength, createRng(1)).move).toBe('take');
    expect(bestMove({ ...swap, isLoud: (_, move) => move !== 'wait' }, '', strength, createRng(1)).move).toBe('wait');
  });
  it('works in small portions, and can be stopped', async () => {
    const work = () => think(four, startOf(FOUR, 0), { ...FRIENDS.strong, positions: 3000 }, createRng(1));
    let portions = 0;
    for (const search = work(); !search.next().done; ) portions++;
    expect(portions).toBeGreaterThan(40);
    const from = performance.now();
    await new Promise<void>((resolve) => ponder(work(), 80, () => resolve()));
    expect(performance.now() - from).toBeGreaterThanOrEqual(79);
    let isDone = false;
    ponder(work(), 0, () => (isDone = true))();
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(isDone).toBe(false);
  });
});
