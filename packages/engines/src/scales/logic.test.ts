import { createRng, EMPTY_CATALOG, forLevel, zResource, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { allHome, fewestPieces, pans, wayToBalance, weightOf, type Place } from './balance.ts';
import { scales, type ScalesConfig, type ScalesRound } from './logic.ts';
import { MOST_THINGS, parcelsFor } from './rounds.ts';
import { angleOf, settle } from './swing.ts';
import { mistakesFor, SETS } from './units.ts';

const time = '2026-01-01T00:00:00.000Z';
const ids = ['melon', 'pear', 'lemon', 'plum', 'cherry'];
const resources = ids.map((id) =>
  zResource.parse({ id, version: 1, kind: 'object', name: { en: id }, category: 'food', image: { hash: Buffer.from(id).toString('hex').padEnd(64, '0'), mime: 'image/svg+xml', bytes: 10 }, createdAt: time, updatedAt: time }),
);
const context = (difficulty: Difficulty, seed: number): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => resources.find((resource) => resource.id === id),
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const make = (preset: Record<string, unknown>) => scales.createConfig({ resources, catalog: EMPTY_CATALOG, preset });
const LEVELS = [1, 2, 3] as const;
const each = (level: object) => ({ levels: { 1: level, 2: level, 3: level } });

/** Everything that a teacher could wish for, at the limits. */
const CONFIGS: [string, ScalesConfig][] = [
  ['things', make({ mode: 'things' })],
  ['few things', make({ mode: 'things', ...each({ most: 3, sorts: 3, rounds: 12 }) })],
  ['two sorts, few', make({ mode: 'things', ...each({ most: 3, sorts: 2, rounds: 12 }) })],
  ['many things', make({ mode: 'things', ...each({ most: 10, sorts: 3, rounds: 12 }) })],
  ['two sorts, many', make({ mode: 'things', ...each({ most: 10, sorts: 2, rounds: 12 }) })],
  ['numbers', make({ mode: 'numbers' })],
  ['small numbers', make({ mode: 'numbers', ...each({ max: 10, pieces: 7, both: false, rounds: 12 }) })],
  ['small numbers on both sides', make({ mode: 'numbers', ...each({ max: 10, pieces: 4, both: true, rounds: 12 }) })],
  ['large numbers', make({ mode: 'numbers', ...each({ max: 100, pieces: 7, both: false, rounds: 12 }) })],
  ['parcels', make({ mode: 'weigh' })],
  ['parcels in ounces', make({ mode: 'weigh', units: 'imperial' })],
  ['twenty heavy parcels', make({ mode: 'weigh', ...each({ size: 'whole', rounds: 20 }) })],
];

describe.each(CONFIGS)('tasks with %s', (_, config) => {
  const rounds = LEVELS.flatMap((difficulty) => Array.from({ length: 40 }, (_, seed) => scales.plan(config, context(difficulty, seed + 1)).map((round, i) => ({ round, difficulty, i, all: forLevel(config.levels, difficulty) }))).flat());

  it('can be solved, and from the second level on never with one weight alone', () => {
    for (const { round, difficulty } of rounds) {
      const pieces = fewestPieces(round);
      expect(pieces, JSON.stringify(round)).toBeLessThan(Infinity);
      expect(pieces, JSON.stringify(round)).toBeGreaterThanOrEqual(difficulty === 1 ? 1 : 2);
    }
  });
  it('fit on a phone', () => {
    for (const { round } of rounds) {
      expect(round.supply.length).toBeLessThanOrEqual(MOST_THINGS);
      expect(round.left.length).toBeLessThanOrEqual(MOST_THINGS);
      expect(round.left.length).toBeGreaterThan(0);
      for (const { value } of [...round.left, ...round.supply]) expect(Number.isInteger(value) && value > 0).toBe(true);
    }
  });
  it('have as many rounds as the level says', () => {
    for (const difficulty of LEVELS) expect(scales.plan(config, context(difficulty, 5))).toHaveLength(config.levels[difficulty].rounds);
  });
  it('respect the largest sum, and never offer the same as lies there already', () => {
    for (const { round, all } of rounds) {
      if (round.mode !== 'numbers') continue;
      expect(weightOf(round.left)).toBeLessThanOrEqual(all.max);
      for (const { value } of round.supply) expect(value).toBeLessThanOrEqual(all.max);
      expect(round.supply.some(({ value }) => round.left.some((load) => load.value === value))).toBe(false);
    }
  });
  it('say what everything weighs in true facts', () => {
    for (const { round } of rounds) {
      const value = new Map([...round.left, ...round.supply].flatMap(({ id, value }) => (id ? [[id, value] as const] : [])));
      for (const { one, count, of } of round.facts) {
        expect(ids.indexOf(one), 'the heavier one comes first').toBeLessThan(ids.indexOf(of));
        if (value.has(one) && value.has(of)) expect(value.get(one)).toBe(count * value.get(of)!);
      }
      // Whoever has to exchange something is told how.
      if (round.mode === 'things' && value.size > 1) for (const id of value.keys()) expect(round.facts.some(({ one, of }) => one === id || of === id)).toBe(true);
    }
  });
  it('never change their mind about what weighs how much', () => {
    for (const difficulty of LEVELS) {
      for (let seed = 1; seed <= 40; seed++) {
        const known = new Map<string, number>();
        for (const { one, count, of } of scales.plan(config, context(difficulty, seed)).flatMap(({ facts }) => facts)) {
          expect(known.get(`${one} ${of}`) ?? count).toBe(count);
          known.set(`${one} ${of}`, count);
        }
      }
    }
  });
  it('have one right label among three', () => {
    for (const { round } of rounds) {
      if (round.mode !== 'weigh') continue;
      expect(new Set(round.labels).size).toBe(3);
      expect(round.labels.filter((label) => label === weightOf(round.left))).toHaveLength(1);
    }
  });
});

describe('the way to a balance', () => {
  const round = { left: [{ value: 8 }], supply: [2, 5, 6, 3].map((value) => ({ value })), both: false } as ScalesRound;
  const go = (places: readonly Place[], start = round) => {
    const now = [...places];
    for (const { index, to } of wayToBalance(start, now)!) now[index] = to;
    const { left, right } = pans(start, now);
    expect(left).toBe(right);
    return now;
  };
  it('goes on with what lies there', () => {
    expect(go(allHome(round))).toHaveLength(4);
    expect(go(['home', 'right', 'home', 'home'])).toEqual(['home', 'right', 'home', 'right']);
    expect(go(['home', 'home', 'right', 'home'])).toEqual(['right', 'home', 'right', 'home']);
  });
  it('takes off first what is too much', () => {
    expect(wayToBalance(round, ['right', 'right', 'right', 'home'])![0]).toEqual({ index: 1, to: 'home' });
  });
  it('puts something on the other side when both are allowed', () => {
    expect(go(['home', 'home'], { left: [{ value: 47 }], supply: [{ value: 3 }, { value: 50 }], both: true } as ScalesRound)).toEqual(['left', 'right']);
  });
  it('says when there is none', () => {
    expect(wayToBalance({ ...round, supply: [{ value: 3 }] }, ['home'])).toBeNull();
  });
});

describe('the lessons', () => {
  const plans = (preset: Record<string, unknown>, difficulty: Difficulty) => Array.from({ length: 40 }, (_, seed) => scales.plan(make(preset), context(difficulty, seed + 1)));
  it('need both pans at the third level of numbers, after a first round without', () => {
    for (const [first, ...others] of plans({ mode: 'numbers' }, 3)) {
      expect(fewestPieces({ ...first, both: false })).toBeLessThan(Infinity);
      for (const round of others) expect(fewestPieces({ ...round, both: false })).toBe(Infinity);
    }
  });
  it('grow from round to round', () => {
    for (const plan of plans({ mode: 'things' }, 1)) expect(plan.map(({ left }) => left.length)).toEqual([2, 3, 4, 5, 6]);
    for (const plan of plans({ mode: 'weigh' }, 2)) expect(plan.map(fewestPieces)).toEqual([2, 3, 4, 4, 5].map((_, i) => fewestPieces(plan[i])).sort((a, b) => a - b));
  });
  it('do not weigh the same parcel twice', () => {
    for (const plan of plans({ mode: 'weigh' }, 3)) expect(new Set(plan.map(({ left }) => left[0].value)).size).toBe(plan.length);
  });
});

describe('units', () => {
  it('weigh every parcel of the row', () => {
    for (const system of ['metric', 'imperial'] as const) {
      for (const size of ['whole', 'small', 'mixed'] as const) {
        const { from, to, step } = SETS[system][size];
        expect(parcelsFor(system, size)).toHaveLength((to - from) / step + 1);
        for (const { weight } of parcelsFor(system, size)) expect(mistakesFor(weight, system, size).length, `${system} ${size} ${weight}`).toBeGreaterThanOrEqual(2);
      }
    }
  });
  it('know the usual mistakes', () => {
    expect(mistakesFor(1050, 'metric', 'mixed').slice(0, 3)).toEqual([150, 1500, 1005]);
    expect(mistakesFor(380, 'metric', 'small')[0]).toBe(830);
    expect(mistakesFor(20, 'imperial', 'mixed')[0]).toBe(14);
  });
});

describe('the swing', () => {
  it('leans to the heavier side, more for more, and stands straight only in balance', () => {
    expect(angleOf(0, 10)).toBe(0);
    expect(angleOf(1, 100)).toBeGreaterThan(2);
    expect(angleOf(-3, 10)).toBeCloseTo(-angleOf(3, 10));
    for (let weight = 1; weight < 100; weight++) expect(angleOf(weight + 1, 100)).toBeGreaterThan(angleOf(weight, 100));
  });
  it('swings past its goal and settles there', () => {
    const swing = { angle: 0, speed: 0 };
    let highest = 0;
    let steps = 0;
    while (!settle(swing, 10) && steps < 2000) {
      highest = Math.max(highest, swing.angle);
      steps++;
    }
    expect(highest).toBeGreaterThan(11);
    expect(highest).toBeLessThan(18);
    expect(swing.angle).toBe(10);
    // Within three seconds.
    expect(steps).toBeLessThan(360);
  });
});
