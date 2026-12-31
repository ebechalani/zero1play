import { createRng, EMPTY_CATALOG, zResource, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { FRIENDS, share, type ShareConfig, type ShareRound } from './logic.ts';
import { allTogether, at, envied, isRestLeft, isShared, missing, move, nextMove, placeOf, solutionFrom, tryOut } from './sharing.ts';
import { allTasks, MOST_EACH, WISH_KINDS } from './tasks.ts';

const time = '2026-01-01T00:00:00.000Z';
const cookie = zResource.parse({ id: 'cookie', version: 1, kind: 'object', name: { en: 'cookie' }, category: 'food', image: { hash: 'a'.repeat(64), mime: 'image/svg+xml', bytes: 10 }, createdAt: time, updatedAt: time });
const context = (difficulty: Difficulty, seed: number, rules: Partial<PlanContext['rules']> = {}): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => cookie,
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
});
const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const configOf = (preset: object) => share.schema.parse({ items: ['cookie'], ...preset });
const MODES = { deal: configOf({}), birthday: configOf({ levels: { 1: { wishes: 'birthday' }, 2: { wishes: 'birthday' }, 3: { wishes: 'birthday' } } }), 'how-many': configOf({ mode: 'how-many', levels: { 3: { most: 50 } } }) };

function everyRound(config: ShareConfig, look: (round: ShareRound, difficulty: Difficulty, at: number) => void) {
  for (const difficulty of LEVELS) for (const seed of SEEDS) share.plan(config, context(difficulty, seed)).forEach((round, i) => look(round, difficulty, i));
}
const sum = (numbers: readonly number[]) => numbers.reduce((a, b) => a + b, 0);

describe.each(Object.entries(MODES))('rounds: %s', (_, config) => {
  it('always come out, with a rest that is not enough for everybody', () => {
    everyRound(config, ({ friends, shares, rest, count, each, hasJar }, difficulty) => {
      const level = config.levels[difficulty];
      expect(sum(shares) + rest).toBe(count);
      expect(count).toBeLessThanOrEqual(level.most);
      expect(friends.length).toBeLessThanOrEqual(level.friends);
      expect(shares).toHaveLength(friends.length);
      expect(new Set(friends).size).toBe(friends.length);
      expect(friends.every((friend) => FRIENDS.includes(friend))).toBe(true);
      expect(rest).toBeGreaterThanOrEqual(0);
      expect(rest).toBeLessThan(friends.length);
      if (!hasJar) expect(rest).toBe(0);
      for (const own of shares) {
        expect(own).toBeGreaterThanOrEqual(1);
        expect(own).toBeLessThanOrEqual(MOST_EACH);
      }
      expect(each).toBeGreaterThanOrEqual(1);
    });
  });
  it('are solved by the solution that is shown, also from the middle of a muddle', () => {
    everyRound(config, (round) => {
      expect(isShared(solutionFrom(allTogether(round), round).at(-1)!, round)).toBe(true);
      const rng = createRng(round.seed);
      let laid = allTogether(round);
      for (let i = 0; i < 30; i++) laid = move(laid, rng.int(0, round.count - 1), rng.pick<'platter' | 'jar' | number>(['platter', 'jar', ...round.shares.keys()]));
      const steps = solutionFrom(laid, round);
      expect(steps.length).toBeLessThanOrEqual(2 * round.count);
      expect(isShared(steps.at(-1) ?? laid, round)).toBe(true);
    });
  });
  it('grow, and do not repeat themselves', () => {
    for (const difficulty of LEVELS) {
      let [first, last] = [0, 0];
      for (const seed of SEEDS) {
        const rounds = share.plan(config, context(difficulty, seed));
        first += rounds[0].count;
        last += rounds.at(-1)!.count;
        expect(new Set(rounds.map(({ friends, each, wish }) => `${friends.length} ${each} ${wish?.kind}`)).size).toBe(rounds.length);
      }
      expect(last).toBeGreaterThan(first);
    }
  });
});

it('gives the friend with a wish exactly what is wished, and everybody else the same', () => {
  const kinds = new Set<string>();
  everyRound(MODES.deal, ({ wish, shares, each }, difficulty, i) => {
    if (difficulty < 3 || i === 0) return expect(wish).toBeNull();
    const { kind, friend, amount } = wish!;
    kinds.add(kind);
    expect(shares[friend]).toBe(kind === 'more' ? each + amount : kind === 'fewer' ? each - amount : each * 2);
    expect(shares.filter((_, at) => at !== friend).every((own) => own === each)).toBe(true);
  });
  expect([...kinds].sort()).toEqual([...WISH_KINDS].sort());
  everyRound(MODES.birthday, ({ wish }) => expect(wish?.kind).toBe('more'));
});

it('has only one fair way: with one more each there would not be enough', () => {
  for (const kind of [null, ...WISH_KINDS]) {
    for (const { friends, each, rest, wish, count } of allTasks(kind, { friends: 6, most: 50, hasRest: true })) {
      const own = (n: number) => (wish === null ? n : wish.kind === 'more' ? n + wish.amount : wish.kind === 'fewer' ? n - wish.amount : n * 2);
      expect((friends - 1) * (each + 1) + own(each + 1)).toBeGreaterThan(count);
      expect((friends - 1) * each + own(each) + rest).toBe(count);
    }
  }
});

it('how many: the right number is offered once, nobody is offered nothing, and the sum is right', () => {
  everyRound(MODES['how-many'], ({ choices, restChoices, each, rest, count, friends, hasJar, hasSum, wish }, difficulty) => {
    expect(wish).toBeNull();
    expect(Math.floor(count / friends.length)).toBe(each);
    expect(count % friends.length).toBe(rest);
    expect(choices.filter((n) => n === each)).toHaveLength(1);
    expect(new Set(choices).size).toBe(choices.length);
    expect(Math.min(...choices)).toBeGreaterThanOrEqual(1);
    expect(restChoices.filter((n) => n === rest)).toHaveLength(hasJar ? 1 : 0);
    expect(Math.min(0, ...restChoices)).toBe(0);
    expect(hasSum).toBe(difficulty === 3);
  });
});

it('is ready with every number of friends and things that a teacher can set', () => {
  for (let friends = 2; friends <= 6; friends++) {
    for (let most = 4; most <= 50; most++) {
      for (const wishes of ['none', 'birthday', 'all'] as const) {
        const config = configOf({ levels: { 2: { friends, most, wishes, rounds: 7 } } });
        const rounds = share.plan(config, context(2, most));
        expect(rounds).toHaveLength(7);
        for (const { count, shares, rest } of rounds) {
          expect(count).toBeLessThanOrEqual(most);
          expect(sum(shares) + rest).toBe(count);
        }
      }
    }
  }
});

describe('the table', () => {
  const round = { shares: [2, 3], rest: 1, count: 6 };
  it('takes things and gives them back', () => {
    let laid = allTogether(round);
    laid = move(move(move(laid, 4, 1), 0, 1), 5, 'jar');
    expect([placeOf(laid, 4), placeOf(laid, 5), placeOf(laid, 1)]).toEqual([1, 'jar', 'platter']);
    expect(at(laid, 1)).toEqual([4, 0]);
    laid = move(move(laid, 4, 'platter'), 0, 'platter');
    expect(laid.platter).toEqual([0, 1, 2, 3, 4]);
  });
  it('knows when only the rest is left, and when it is over', () => {
    let laid = allTogether(round);
    const steps = solutionFrom(laid, round);
    expect(steps).toHaveLength(6);
    laid = steps[4];
    expect(isRestLeft(laid, round)).toBe(true);
    expect(isShared(laid, round)).toBe(false);
    expect(nextMove(laid, round)).toEqual({ thing: 5, to: 'jar' });
    expect(isShared(steps[5], round)).toBe(true);
    expect(nextMove(steps[5], round)).toBeNull();
  });
  it('lets friends look at each other only when it is really unfair', () => {
    const start = allTogether(round);
    expect(envied(start, round)).toBeNull();
    expect(envied(move(start, 0, 0), round)).toBeNull();
    const equal = { shares: [3, 3], rest: 0, count: 6 };
    const [one, two] = [move(allTogether(equal), 0, 0), move(move(allTogether(equal), 0, 0), 1, 0)];
    expect(envied(one, equal)).toBeNull();
    expect(envied(two, equal)).toEqual({ by: [1], plate: 0 });
    // Whoever has a wish may be ahead, but nobody may have more than belongs to them.
    expect(envied(move(move(start, 0, 1), 1, 1), round)).toBeNull();
    // The second one has more, and that is right.
    expect(envied(solutionFrom(start, round).at(-1)!, round)).toBeNull();
    const all = [0, 1, 2, 3, 4].reduce((laid, thing) => move(laid, thing, thing < 3 ? 0 : 1), move(start, 5, 'jar'));
    expect(envied(all, round)).toEqual({ by: [1], plate: 0 });
  });
  it('tries out a number: too many, and the last one gets nothing', () => {
    expect(tryOut({ shares: [2, 2, 2], rest: 0, count: 6 }, 3).plates.map(({ length }) => length)).toEqual([3, 3, 0]);
    expect(tryOut({ shares: [2, 2, 2], rest: 0, count: 6 }, 1)).toEqual({ platter: [3, 4, 5], jar: [], plates: [[0], [1], [2]] });
  });

  it('knows how much is missing, so that a repair is not a mistake', () => {
    const task = { shares: [2, 2, 2], rest: 1, count: 7 };
    const unfair = [0, 1, 2, 3].reduce((laid, thing) => move(laid, thing, 0), allTogether(task));
    expect(missing(unfair, task)).toBe(4);
    expect(missing(move(unfair, 0, 1), task)).toBe(3);
    expect(missing(solutionFrom(unfair, task).at(-1)!, task)).toBe(0);
  });
});
