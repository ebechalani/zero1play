import { createRng, EMPTY_CATALOG, zResource, type FileRef, type Lang, type PlanContext, type Resource } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { where, zWhereConfig, type HandsRound, type NameRound, type PutRound, type WhereConfig } from './logic.ts';
import { isTrueAt, placeOf, placesOf, RELATIONS, type Relation } from './places.ts';
import { inPicture } from './plan.ts';

const time = '2026-01-01T00:00:00.000Z';
const file = (id: string): FileRef => ({ hash: Buffer.from(id).toString('hex').padEnd(64, '0').slice(0, 64), mime: 'image/svg+xml', bytes: 10 });
const THINGS: Resource[] = ['cat', 'dog', 'teddy-bear', 'ball', 'chair'].map((id) => zResource.parse({ id, version: 1, kind: 'object', name: { en: id, fr: id, ar: id }, category: 'toys', image: file(id), createdAt: time, updatedAt: time }));

type Level = 1 | 2 | 3;
const play = (mode: WhereConfig['mode'], level: Level, change: Partial<WhereConfig['levels'][1]> = {}, lang: Lang = 'en') => {
  const base = where.createConfig({ resources: THINGS, catalog: EMPTY_CATALOG, preset: { mode } });
  const config = zWhereConfig.parse({ ...base, levels: { ...base.levels, [level]: { ...base.levels[level], ...change } } });
  return Array.from({ length: 60 }, (_, seed) => {
    const ctx: PlanContext = {
      lang, numerals: 'western', difficulty: level, rng: createRng(seed + 1), catalog: EMPTY_CATALOG, resource: (id) => THINGS.find((one) => one.id === id),
      rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
    };
    return where.plan(config, ctx);
  });
};
const LEVELS = [1, 2, 3] as const;
const relations = (rounds: NameRound[]) => new Set(rounds.map(({ answer }) => placeOf(answer).at));

describe('where: which words fit', () => {
  it.each(LEVELS)('level %i: exactly one answer is true, and all are different', (level) => {
    for (const round of (play('name', level) as NameRound[][]).flat()) {
      expect(round.choices.filter((choice) => isTrueAt(round.world, choice, round.answer))).toHaveLength(1);
      expect(new Set(round.choices).size).toBe(round.choices.length);
      expect(round.choices.length).toBeGreaterThan(1);
      expect(placesOf(round.world)).toContain(round.answer);
      // Two answers that are true for the same place would also be unfair to each other.
      expect(round.choices.some((a) => round.choices.some((b) => a !== b && isTrueAt(round.world, a, b) && isTrueAt(round.world, b, a)))).toBe(false);
    }
  });

  it('starts with in, on and under, one thing and two answers, and then grows', () => {
    const games = play('name', 1) as NameRound[][];
    expect([...relations(games.flat())].sort()).toEqual(['in', 'on', 'under']);
    for (const rounds of games) {
      expect(rounds).toHaveLength(5);
      expect(rounds[0].world.marks).toHaveLength(1);
      expect(rounds[4].choices).toHaveLength(3);
      for (const { choices } of rounds) expect(choices.every((id) => ['in', 'on', 'under'].includes(placeOf(id).at))).toBe(true);
    }
  });
  it('adds the places around a thing at level 2', () => {
    const games = play('name', 2) as NameRound[][];
    expect(relations(games.flat())).toEqual(new Set(['in', 'on', 'under', 'behind', 'front', 'beside', 'between']));
    expect(games.flat().every(({ world }) => world.person === null)).toBe(true);
  });
  it('asks for somebody’s own left and right at level 3, first from behind, then face to face, and at last for two things at once', () => {
    for (const rounds of play('name', 3) as NameRound[][]) {
      expect(rounds).toHaveLength(8);
      expect(rounds.slice(0, 3).every(({ world }) => world.person?.seen !== 'front')).toBe(true);
      expect(rounds.at(-1)!.world.person?.seen).toBe('front');
      expect(placeOf(rounds.at(-1)!.answer).side).toBeDefined();
      expect(rounds.filter(({ answer }) => placeOf(answer).side).length).toBeGreaterThan(1);
      expect(relations(rounds).has('left') || relations(rounds).has('right')).toBe(true);
    }
  });
  it('offers the same place on the other side as well when there are two conditions', () => {
    const both = (play('name', 3) as NameRound[][]).flat().filter(({ answer }) => placeOf(answer).side);
    expect(both.every(({ answer, choices }) => choices.some((id) => placeOf(id).at === placeOf(answer).at && placeOf(id).side !== placeOf(answer).side))).toBe(true);
  });
  it('does not show the same thing twice in a row', () => {
    for (const rounds of [...play('name', 1), ...play('name', 2)] as NameRound[][]) {
      const same = rounds.filter((round, i) => i > 0 && round.world.marks.join() === rounds[i - 1].world.marks.join());
      expect(same.length).toBeLessThan(2);
    }
  });
  it.each(RELATIONS)('can practise only "%s"', (at: Relation) => {
    const rounds = (play('name', 2, { places: [at] }) as NameRound[][]).flat();
    expect(relations(rounds)).toEqual(new Set([at]));
    expect(rounds.every(({ choices }) => choices.length > 1)).toBe(true);
  });
});

it('where: never asks for a chair beside a chair, or for a bear beside a bear', () => {
  const rounds = [...play('name', 2), ...play('name', 3)].flat() as NameRound[];
  expect(rounds.some(({ thingId, world }) => (thingId === 'chair' && world.marks.includes('chair')) || (thingId === 'teddy-bear' && world.person?.id === 'bear'))).toBe(false);
  expect(new Set(rounds.map(({ thingId }) => thingId)).size).toBe(THINGS.length);
});

describe('where: putting things in their place', () => {
  it.each(LEVELS)('level %i: no thing takes the place of another, whatever the child chooses', (level) => {
    for (const { world, errands } of (play('put', level) as PutRound[][]).flat()) {
      const spots = placesOf(world);
      expect(new Set(errands.map(({ thingId }) => thingId)).size).toBe(errands.length);
      for (const errand of errands) {
        const right = spots.filter((spot) => isTrueAt(world, errand.place, spot));
        expect(right.length).toBeGreaterThan(0);
        // Something is always wrong as well, otherwise there is nothing to find out.
        expect(right.length).toBeLessThan(spots.length);
        for (const other of errands) if (other !== errand) expect(right.some((spot) => isTrueAt(world, other.place, spot) && right.length === 1)).toBe(false);
      }
      expect(errands.length).toBeLessThan(spots.length);
      expect(solvable(errands.map(({ place }) => spots.filter((spot) => isTrueAt(world, place, spot))))).toBe(true);
    }
  });
});
/** Whatever was chosen before, there is a free place for everything. */
function solvable(wishes: string[][], taken: string[] = []): boolean {
  const [first, ...rest] = wishes;
  return !first || (first.some((spot) => !taken.includes(spot)) && first.filter((spot) => !taken.includes(spot)).every((spot) => solvable(rest, [...taken, spot])));
}

describe('where: left and right hands', () => {
  it.each(LEVELS)('level %i: both sides come equally often, and never three times in a row', (level) => {
    for (const rounds of play('hands', level) as HandsRound[][]) {
      const lefts = rounds.filter(({ side }) => side === 'left').length;
      expect(Math.abs(rounds.length - 2 * lefts)).toBeLessThan(3);
      expect(rounds.some(({ side }, i) => i > 1 && rounds[i - 1].side === side && rounds[i - 2].side === side)).toBe(false);
      expect(rounds[0].who).toBe('hand');
    }
  });
  it('turns hands further and further', () => {
    const most = (level: Level) => Math.max(...(play('hands', level) as HandsRound[][]).flat().map(({ turn }) => Math.abs(turn)));
    expect(most(1)).toBeLessThan(21);
    expect(most(2)).toBe(90);
    expect(most(3)).toBe(180);
    const easy = (play('hands', 1) as HandsRound[][]).flat();
    expect(easy.every(({ who, seen }) => who === 'hand' && seen === 'back')).toBe(true);
  });
  it('knows that somebody who looks at us has the left hand on our right', () => {
    expect(inPicture('left', 'back')).toBe('left');
    expect(inPicture('left', 'front')).toBe('right');
    expect(inPicture('right', 'front')).toBe('left');
  });
  it('asks about a hand, or about the hand that somebody holds up', () => {
    const config = zWhereConfig.parse({ mode: 'hands' });
    const asked = (round: HandsRound) => where.instructions!(config, 3, round).en;
    const rounds = (play('hands', 3) as HandsRound[][]).flat();
    for (const round of rounds) expect(asked(round)).toBe(round.who === 'hand' ? 'Is it a left hand or a right hand?' : 'Which hand is up: left or right?');
  });
  it('needs no pictures at all', () => {
    const config = zWhereConfig.parse({ mode: 'hands' });
    expect(where.resourceIds(config)).toEqual([]);
    expect(where.printable!(config)).toBe(true);
    expect(where.printable!({ ...config, mode: 'put' })).toBe(false);
  });
});
