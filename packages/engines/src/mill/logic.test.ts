import { createRng, EMPTY_CATALOG, type Difficulty, type Rules as ActivityRules } from '@zero1/core';
import { ordersIn, unvowelledWords } from '@zero1/i18n';
import { describe, expect, it } from 'vitest';
import { isSameMove, other, type Side } from '../kit/match/rules.ts';
import { bestMove, type Strength } from '../kit/match/search.ts';
import { BOARDS, boardFor } from './board.ts';
import { strengthOf } from './friends.ts';
import { puzzlesFor } from './puzzles.ts';
import { chooseRacks, LOOKS, unitFor } from './layout.ts';
import { mill, type MillRound } from './logic.ts';
import { millRules, QUIET_END, startOf, type MillMove, type MillRules, type MillState } from './rules.ts';
import { S, wordsFor } from './strings.ts';

const [three, six, nine] = BOARDS.map(boardFor) as [ReturnType<typeof boardFor>, ReturnType<typeof boardFor>, ReturnType<typeof boardFor>];
/** A place by its column and row. */
const at = (board: typeof nine, x: number, y: number) => board.places.findIndex((place) => place.x === x && place.y === y);
/** A position with the pieces of both sides at these columns and rows, when all are put. */
const position = (board: typeof nine, rings: number[][], bars: number[][], more: Partial<MillState> = {}): MillState => {
  const cells = board.places.map(({ x, y }) => (rings.some(([a, b]) => a === x && b === y) ? '0' : bars.some(([a, b]) => a === x && b === y) ? '1' : '.')).join('');
  return { ...startOf(board, 0), hand: [0, 0], cells, ...more };
};
const has = (moves: MillMove[], move: MillMove) => moves.some((one) => isSameMove(one, move));

describe('the boards', () => {
  it('have their places, lines and mills', () => {
    expect([three, six, nine].map(({ places, mills }) => [places.length, mills.length])).toEqual([[9, 8], [16, 8], [24, 16]]);
    expect([three, six, nine].map(({ near }) => near.flat().length / 2)).toEqual([16, 20, 32]);
  });
  it('join two places in both directions, along straight lines, with nothing between them', () => {
    for (const { places, near, lines, mills, mates } of [three, six, nine]) {
      expect(new Set(places.map(({ x, y }) => `${x} ${y}`)).size).toBe(places.length);
      near.forEach((list, from) => {
        expect(new Set(list).size).toBe(list.length);
        expect(list).not.toContain(from);
        for (const to of list) expect(near[to]).toContain(from);
      });
      for (const line of lines) {
        const [one, two] = [places[line[0]!]!, places[line.at(-1)!]!];
        for (const place of line) expect((place === line[0] ? 0 : (places[place]!.x - one.x) * (two.y - one.y) - (places[place]!.y - one.y) * (two.x - one.x))).toBe(0);
        line.slice(1).forEach((place, i) => expect(near[line[i]!]).toContain(place));
      }
      expect(new Set(mills.map((line) => [...line].sort((a, b) => a - b).join())).size).toBe(mills.length);
      // Every place knows all its mills. On the biggest board there are always two.
      expect(mates.flat()).toHaveLength(3 * mills.length);
      if (places.length === 24) expect(mates.every((list) => list.length === 2)).toBe(true);
    }
  });
  it('do not jump over the middle of the big boards', () => {
    expect(nine.near[at(nine, 3, 2)]).not.toContain(at(nine, 3, 4));
    expect(six.near[at(six, 2, 1)]).toEqual(expect.arrayContaining([at(six, 2, 0), at(six, 1, 1), at(six, 3, 1)]));
    expect(six.near[at(six, 2, 1)]).toHaveLength(3);
  });
});

describe('the rules', () => {
  const rules = millRules(nine, { flies: true });
  it('put all pieces first, on any empty place', () => {
    let state = startOf(nine, 0);
    expect(rules.moves(state)).toHaveLength(24);
    state = rules.play(state, { to: 0 });
    expect(state).toMatchObject({ turn: 1, hand: [8, 9], isMill: false });
    expect(rules.moves(state)).toHaveLength(23);
    expect(has(rules.moves(state), { to: 0 })).toBe(false);
  });
  it('then slide to the next empty place of a line', () => {
    const state = position(nine, [[0, 0], [3, 2], [5, 5], [6, 6]], [[3, 0], [4, 4], [2, 4], [3, 4]]);
    const from = (x: number, y: number) => rules.moves(state).filter((move) => 'to' in move && move.from === at(nine, x, y)).map((move) => ('to' in move ? move.to : -1)).sort((a, b) => a - b);
    expect(from(0, 0)).toEqual([at(nine, 0, 3)]);
    expect(from(3, 2)).toEqual([at(nine, 3, 1), at(nine, 2, 2), at(nine, 4, 2)].sort((a, b) => a - b));
    expect(rules.moves(state).every((move) => 'from' in move)).toBe(true);
  });
  it('close a mill by putting or sliding, and the same side takes a piece', () => {
    const state = position(nine, [[0, 0], [3, 0], [6, 3], [5, 5]], [[1, 1], [3, 1], [2, 4], [4, 4]]);
    const after = rules.play(state, { from: at(nine, 6, 3), to: at(nine, 6, 0) });
    expect(after).toMatchObject({ isMill: true, turn: 0, quiet: 0 });
    expect(rules.millsAt(after.cells, at(nine, 6, 0))).toEqual([[at(nine, 0, 0), at(nine, 3, 0), at(nine, 6, 0)]]);
    expect(rules.moves(after)).toHaveLength(4);
    const taken = rules.play(after, { take: at(nine, 1, 1) });
    expect(taken).toMatchObject({ isMill: false, turn: 1 });
    expect(rules.count(taken, 1)).toBe(3);
    // A piece that leaves a line does not count for it.
    const along = position(nine, [[0, 0], [3, 0], [6, 6], [5, 5]], []);
    expect(rules.play(along, { from: at(nine, 3, 0), to: at(nine, 6, 0) }).isMill).toBe(false);
  });
  it('take nothing out of a mill, unless there is nothing else', () => {
    const closed = [[1, 1], [3, 1], [5, 1]];
    const mixed = position(nine, [[0, 0], [3, 0], [6, 0]], [...closed, [2, 4]], { isMill: true });
    expect(rules.moves(mixed)).toEqual([{ take: at(nine, 2, 4) }]);
    const only = position(nine, [[0, 0], [3, 0], [6, 0]], closed, { isMill: true });
    expect(rules.moves(only)).toHaveLength(3);
  });
  it('take one piece also for two mills at once', () => {
    const state = position(nine, [[0, 0], [3, 0], [6, 3], [6, 6], [5, 1]], [[1, 1], [2, 4], [4, 4], [3, 5]], { hand: [1, 0] });
    const after = rules.play(state, { to: at(nine, 6, 0) });
    expect(rules.millsAt(after.cells, at(nine, 6, 0))).toHaveLength(2);
    expect(rules.play(after, rules.moves(after)[0]!).turn).toBe(1);
  });
  it('let the last three fly, when all are put and the setting says so', () => {
    const state = position(nine, [[0, 0], [3, 2], [6, 6]], [[1, 1], [2, 4], [4, 4], [3, 5]]);
    expect(rules.canFly(state, 0)).toBe(true);
    expect(rules.canFly(state, 1)).toBe(false);
    expect(rules.moves(state)).toHaveLength(3 * 17);
    expect(rules.canFly({ ...state, hand: [1, 0] }, 0)).toBe(false);
    const grounded = millRules(nine);
    expect(grounded.canFly(state, 0)).toBe(false);
    expect(grounded.moves(state).length).toBeLessThan(10);
  });
  it('end with two pieces, or without a move', () => {
    const few = position(nine, [[0, 0], [3, 2]], [[1, 1], [2, 4], [4, 4]]);
    expect([rules.outcome(few), rules.reason(few)]).toEqual([1, 'few']);
    expect(rules.outcome({ ...few, hand: [1, 0] })).toBeNull();
    const stuck = position(nine, [[0, 0], [3, 0], [6, 0], [0, 3]], [[3, 1], [6, 3], [1, 3], [0, 6], [1, 1]]);
    expect([rules.outcome(stuck), rules.reason(stuck)]).toEqual([1, 'stuck']);
    expect(rules.moves(stuck)).toEqual([]);
    expect(rules.outcome({ ...stuck, turn: 1 })).toBeNull();
    // Whoever flies is never stuck.
    expect(rules.outcome(position(nine, [[0, 0], [3, 0], [6, 0]], [[3, 1], [6, 3], [1, 3], [0, 3], [1, 1]]))).toBeNull();
  });
  it('are a draw after fifty moves without a mill, and know when a position comes back', () => {
    let state = position(nine, [[0, 0], [3, 2], [6, 6], [5, 5]], [[1, 1], [2, 4], [4, 4], [6, 0]]);
    const first = rules.key!(state);
    const steps: MillMove[] = [[[0, 0], [0, 3]], [[1, 1], [1, 3]], [[0, 3], [0, 0]], [[1, 3], [1, 1]]].map(([from, to]) => ({ from: at(nine, from![0]!, from![1]!), to: at(nine, to![0]!, to![1]!) }));
    for (let i = 0; i < QUIET_END; i++) {
      expect(rules.outcome(state)).toBeNull();
      state = rules.play(state, steps[i % 4]!);
      if (i === 3) expect(rules.key!(state)).toBe(first);
      if (i === 1) expect(rules.key!(state)).not.toBe(first);
    }
    expect([rules.outcome(state), rules.reason(state)]).toEqual(['draw', 'long']);
  });
  it('of the smallest board: a line wins, and with the lid nobody begins in the middle', () => {
    const small = millRules(three);
    const middle = at(three, 1, 1);
    let state = startOf(three, 0);
    expect(small.moves(state)).toHaveLength(9);
    const covered = millRules(three, { lid: true });
    expect(has(covered.moves(state), { to: middle })).toBe(false);
    expect(has(covered.moves(covered.play(state, { to: 0 })), { to: middle })).toBe(true);
    for (const to of [0, 1, 4, 2]) state = small.play(state, { to });
    // 0 has the corner and the middle and needs the other corner.
    state = small.play(state, { to: 8 });
    expect([small.outcome(state), small.reason(state), small.moves(state)]).toEqual([0, 'mill', []]);
  });
  it('say which lines are almost a mill', () => {
    const top = [at(nine, 0, 0), at(nine, 3, 0), at(nine, 6, 0)];
    const state = position(nine, [[0, 0], [3, 0], [6, 3], [5, 5]], [[1, 1], [3, 1], [2, 4], [4, 4]]);
    // Nobody of the others can come into their gaps.
    expect(rules.almost(state)).toEqual([{ side: 0, mill: top }]);
    expect(rules.almost({ ...state, hand: [0, 1] })).toHaveLength(3);
  });
});

describe('matches', () => {
  /** The rules once more, in the simplest words, to compare with. */
  const allowed = (rules: MillRules, { cells, turn, hand, isMill }: MillState): string[] => {
    const { board } = rules;
    const all = board.places.map((_, i) => i);
    const isIn = (place: number) => board.mills.some((line) => line.includes(place) && line.every((one) => cells[one] === cells[place]));
    if (isMill) {
      const theirs = all.filter((place) => cells[place] === String(other(turn)));
      const free = theirs.filter((place) => !isIn(place));
      return (free.length > 0 ? free : theirs).map((take) => JSON.stringify({ take }));
    }
    const empty = all.filter((place) => cells[place] === '.');
    if (hand[turn] > 0) return empty.map((to) => JSON.stringify({ to }));
    const mine = all.filter((place) => cells[place] === String(turn));
    return mine.flatMap((from) => empty.filter((to) => rules.canFly({ cells, turn, hand, isMill, quiet: 0 }, turn) || board.near[from]!.includes(to)).map((to) => JSON.stringify({ from, to })));
  };
  it('at random keep to the rules and come to an end', { timeout: 30_000 }, () => {
    const reasons = new Set<string>();
    for (const board of [three, six, nine]) {
      const rules = millRules(board, { flies: board === nine });
      for (let seed = 1; seed <= 150; seed++) {
        const rng = createRng(seed);
        let state = startOf(board, (seed % 2) as Side);
        while (rules.outcome(state) === null) {
          const moves = rules.moves(state);
          expect(moves.length).toBeGreaterThan(0);
          expect(moves.map((move) => JSON.stringify(move)).sort()).toEqual(allowed(rules, state).sort());
          expect(rules.judge(state, 0) + rules.judge(state, 1)).toBeCloseTo(0);
          const before = JSON.stringify(state);
          const next = rules.play(state, rng.pick(moves));
          expect(JSON.stringify(state)).toBe(before);
          // Nobody ever takes more pieces than there is room for in the rack.
          for (const side of [0, 1] as const) expect(next.hand[side] + board.men - next.hand[other(side)] - rules.count(next, other(side))).toBeLessThanOrEqual(board.men);
          state = next;
        }
        reasons.add(rules.reason(state)!);
        expect(rules.reason(state) === 'long' ? 'draw' : other(state.turn)).toBe(rules.outcome(state));
      }
    }
    expect([...reasons].sort()).toEqual(['few', 'long', 'mill', 'stuck']);
  });
  it('are won by the friend that looks more closely', { timeout: 60_000 }, () => {
    const play = (rules: MillRules, strengths: [Strength, Strength], seed: number, begins: Side) => {
      let state = startOf(rules.board, begins);
      const rng = createRng(seed);
      const seen = new Map<string, number>();
      for (;;) {
        const key = rules.key!(state);
        seen.set(key, (seen.get(key) ?? 0) + 1);
        const outcome = rules.outcome(state);
        if (outcome !== null) return outcome;
        if (seen.get(key)! >= 3) return 'draw';
        const { move } = bestMove(rules, state, strengths[state.turn], rng, seen);
        expect(has(rules.moves(state), move)).toBe(true);
        state = rules.play(state, move);
      }
    };
    const points = (board: MillRound['board'], better: MillRound['friend'], worse: MillRound['friend'], matches: number) => {
      const rules = millRules(boardFor(board), { flies: board === 'nine', lid: board === 'three' });
      let sum = 0;
      for (let seed = 1; seed <= matches; seed++) {
        const outcome = play(rules, [strengthOf({ board, friend: better }, 0, 1), strengthOf({ board, friend: worse }, 0, 1)], seed, (seed % 2) as Side);
        sum += outcome === 0 ? 1 : outcome === 1 ? -1 : 0;
      }
      return sum / matches;
    };
    expect(points('three', 'attentive', 'careless', 24)).toBeGreaterThan(0.3);
    expect(points('three', 'strong', 'attentive', 24)).toBeGreaterThan(0.3);
    expect(points('six', 'attentive', 'careless', 8)).toBeGreaterThan(0.2);
    expect(points('nine', 'attentive', 'careless', 6)).toBeGreaterThan(0.2);
    expect(points('six', 'strong', 'attentive', 3)).toBeGreaterThan(0);
  });
});

describe('the rounds', () => {
  const plan = (preset: object, difficulty: Difficulty, rules: Partial<ActivityRules> = {}) =>
    mill.plan(mill.schema.parse(preset), { lang: 'en', numerals: 'western', difficulty, rng: createRng(5), catalog: EMPTY_CATALOG, resource: () => undefined, rules: { rounds: null, ...rules } as ActivityRules });
  it('go from the smallest board to the biggest', () => {
    expect(([1, 2, 3] as const).map((level) => [plan({}, level)[0]!.board, plan({}, level).length])).toEqual([['three', 3], ['six', 2], ['nine', 1]]);
    expect(plan({}, 3, { rounds: 4 })).toHaveLength(4);
  });
  it('use the lid on the smallest board and wings on the biggest only', () => {
    expect(plan({}, 1)[0]).toMatchObject({ lid: false, flies: false, begins: 'child' });
    expect(plan({ levels: { 2: { board: 'three' } } }, 2)[0]).toMatchObject({ lid: true, flies: false });
    expect(plan({}, 2)[0]).toMatchObject({ lid: false, flies: false });
    expect(plan({}, 3)[0]).toMatchObject({ lid: false, flies: true });
    expect(plan({ flies: false }, 3)[0]).toMatchObject({ flies: false });
  });
});

it('puzzles for paper have one answer, and all are different', () => {
  for (const board of [three, six, nine]) {
    for (let seed = 1; seed <= 40; seed++) {
      const puzzles = puzzlesFor(millRules(board), seed, 6);
      expect(puzzles).toHaveLength(6);
      expect(puzzlesFor(millRules(board), seed, 6)).toEqual(puzzles);
      for (const { cells, answer } of puzzles) {
        const closing = board.places.flatMap((_, at) => (cells[at] === '.' && board.mills.some((line) => line.includes(at) && line.every((place) => place === at || cells[place] === '0')) ? [at] : []));
        expect(closing).toEqual([answer]);
        expect(board.mills.some((line) => line.every((place) => cells[place] === '1'))).toBe(false);
      }
    }
  }
});

describe('the table', () => {
  it('has room for every piece on every stage', () => {
    for (const board of [three, six, nine]) {
      for (const [width, height, least] of [[340, 380, 34], [340, 480, 44], [370, 650, 48], [560, 250, 34], [820, 300, 40], [1000, 600, 64], [1500, 900, 100]] as const) {
        const racks = chooseRacks({ width, height }, board);
        const unit = unitFor({ width, height }, board, racks);
        expect(unit, `${board.name} ${width}x${height} ${racks}`).toBeGreaterThanOrEqual(least);
        expect(LOOKS[board.name].piece).toBeLessThan(1);
      }
    }
  });
});

it('speaks to every child in Arabic, with all vowel marks', () => {
  const phrases = [...Object.values(S), ...(['mill', 'few', 'stuck', 'long', null] as const).flatMap((reason) => Object.values(wordsFor(reason, true)))];
  expect(phrases.flatMap(({ id, ar }) => [...unvowelledWords(ar), ...ordersIn(ar)].map((word) => `${id}: ${word}`))).toEqual([]);
  for (const { id, en, fr, ar } of phrases) for (const text of [fr, ar]) expect((text.match(/{\w+}/g) ?? []).sort(), id).toEqual((en.match(/{\w+}/g) ?? []).sort());
});
