import { createRng, EMPTY_CATALOG, zResource, type Difficulty, type PlanContext } from '@zero1/core';
import { unvowelledWords } from '@zero1/i18n/vowels.ts';
import { expect, it } from 'vitest';
import { LOADS, twinOf, type Load } from './loads.ts';
import { askedIn, FEWEST, instructionOf, orderOf, TASKS, train, type TrainRound } from './logic.ts';
import { AROUND, GAP, LOCO, planRoom, planSign, TALL } from './plan.ts';
import { NAMES, PAPER, S } from './strings.ts';

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const LEVELS = [1, 2, 3] as const;
const time = '2026-01-01T00:00:00.000Z';
const thing = (id: string, name = id, category = id < 'm' ? 'animals' : 'food') =>
  zResource.parse({ id, version: 1, kind: 'animal', name: { en: name, fr: name, ar: name }, category, attributes: {}, image: { hash: Buffer.from(id).toString('hex').padEnd(64, '0'), mime: 'image/svg+xml', bytes: 10 }, createdAt: time, updatedAt: time });
const THINGS = ['ant', 'bat', 'cow', 'dog', 'elk', 'fox', 'milk', 'nut', 'oat', 'pea', 'rice', 'soup'].map((id) => thing(id));

const context = (difficulty: Difficulty, seed = 1, rules: Partial<PlanContext['rules']> = {}, things = THINGS): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => things.find((resource) => resource.id === id),
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
});
const LOADED = train.schema.parse({});
const PICTURES = train.schema.parse({ wagons: 'pictures', items: THINGS.map(({ id }) => id) });

/** What must hold in every round of every game. */
function isFair({ task, train, shed, steps }: TrainRound) {
  const order = orderOf({ task, train });
  const asked = askedIn({ steps, train });
  expect(new Set(train).size, 'a wagon stands in the train once').toBe(train.length);
  expect(new Set(shed).size, 'and in the shed once').toBe(shed.length);
  // Everything that is asked can be found, and one right wagon belongs to each place.
  for (const place of asked) expect(shed.filter((id) => id === order[place])).toHaveLength(1);
  expect(new Set(asked).size).toBe(asked.length);
  expect(shed.some((id) => !train.includes(id)), 'somebody was not in the train').toBe(true);
  expect(shed.length).toBeLessThanOrEqual(10);
  for (const { clue, place } of steps) {
    expect(Math.abs(clue - place)).toBe(1);
    expect(shed).not.toContain(train[clue]);
  }
  expect(new Set(steps.flatMap(({ clue, place }) => [clue, place])).size, 'no question answers another one').toBe(steps.length * 2);
}

it('makes fair rounds at every level, with loads and with pictures', () => {
  for (const config of [LOADED, PICTURES]) for (const level of LEVELS) for (const seed of SEEDS) train.plan(config, context(level, seed)).forEach(isFair);
});

it('makes fair rounds whatever a teacher chooses', () => {
  for (const wagons of ['loads', 'pictures'] as const)
    for (const task of TASKS)
      for (const similar of [true, false])
        for (const [first, last] of [[2, 2], [2, 7], [7, 7], [7, 2]])
          for (const shed of [3, 10]) {
            const level = { first, last, shed, similar, tasks: [task], rounds: 4 };
            const config = train.schema.parse({ ...PICTURES, wagons, levels: { 1: level, 2: level, 3: level } });
            const rounds = train.plan(config, context(2, first + last + shed));
            rounds.forEach(isFair);
            expect([rounds[0].train.length, rounds[3].train.length]).toEqual([first, last]);
          }
});

it('grows within a level and from level to level', () => {
  const sizes = LEVELS.map((level) => train.plan(LOADED, context(level)).map(({ train, shed, steps }) => [train.length, shed.length, steps.length]));
  expect(sizes[0].map(([wagons]) => wagons)).toEqual([2, 2, 3, 3]);
  expect(sizes[0].every(([, shed]) => shed === 4)).toBe(true);
  expect(sizes[1].every(([wagons, shed]) => wagons === 4 && shed === 6)).toBe(true);
  expect(sizes[2].map(([wagons]) => wagons)).toEqual([5, 5, 6, 6, 6]);
  expect(sizes[2].every(([, shed]) => shed === 8)).toBe(true);
  expect(train.plan(LOADED, context(3)).map(({ task }) => task)).toEqual(['same', 'backwards', 'neighbours', 'same', 'backwards']);
});

it('says a task only when it is a new one', () => {
  expect(train.plan(LOADED, context(3)).map(({ isNew }) => isNew)).toEqual([false, true, true, true, true]);
  expect(train.plan(LOADED, context(2)).some(({ isNew }) => isNew)).toBe(false);
});

it('leaves open what to do when a level has several tasks, so that nothing contradicts the round', () => {
  expect(train.plan(LOADED, context(3)).every(({ isMixed }) => isMixed)).toBe(true);
  expect(train.plan(LOADED, context(2)).some(({ isMixed }) => isMixed)).toBe(false);
  expect(train.instructions(LOADED, 3).en).toBe('Look closely at the train!');
  expect(train.instructions(LOADED, 2)).toEqual(instructionOf('same'));
});

it('turns the train around only when it is asked for backwards', () => {
  expect(orderOf({ task: 'backwards', train: ['a', 'b', 'c'] })).toEqual(['c', 'b', 'a']);
  expect(orderOf({ task: 'same', train: ['a', 'b', 'c'] })).toEqual(['a', 'b', 'c']);
});

it('puts wagons that look alike into the shed when a level asks for it, and only then', () => {
  for (const seed of SEEDS) {
    const twinsIn = (level: Difficulty) => train.plan(LOADED, context(level, seed)).map(({ train, shed }) => shed.filter((id) => !train.includes(id) && train.includes(twinOf(id as Load))).length);
    expect(twinsIn(1)).toEqual([0, 0, 0, 0]);
    expect(twinsIn(2)).toEqual([2, 2, 2, 2]);
  }
  expect(LOADS.every((load) => twinOf(twinOf(load)) === load && twinOf(load) !== load)).toBe(true);
});

it('uses every picture before one comes back, and keeps an order that a teacher gave', () => {
  const seen = train.plan(PICTURES, context(2)).slice(0, 3).flatMap(({ train }) => train);
  expect(new Set(seen).size).toBe(12);
  expect(train.plan(PICTURES, context(2, 5, { shuffle: false }))[0].train).toEqual(['ant', 'bat', 'cow', 'dog']);
});

it('copes with four pictures, and never offers two things with the same name', () => {
  const few = { ...PICTURES, items: PICTURES.items.slice(0, FEWEST) };
  for (const level of LEVELS) for (const seed of SEEDS) for (const round of train.plan(few, context(level, seed))) isFair(round);
  expect(train.plan({ ...few, items: few.items.slice(1) }, context(1))).toEqual([]);
  expect(train.validate({ ...few, items: few.items.slice(1) }, context(1))).toHaveLength(1);
  const twins = [...THINGS, thing('cow-2', 'Cow')];
  for (const seed of SEEDS) for (const { shed, train: wagons } of train.plan({ ...PICTURES, items: twins.map(({ id }) => id) }, context(3, seed, {}, twins))) expect([...shed, ...wagons]).not.toContain('cow-2');
});

it('fits every stage, with wagons that a finger can hit', () => {
  const stages = [[340, 380], [360, 420], [370, 600], [560, 250], [640, 300], [744, 760], [1000, 620], [1200, 620], [1500, 900]];
  for (const [width, height] of stages)
    for (const [wagons, shed, isSigned] of [[2, 3], [2, 4], [3, 4], [4, 6], [5, 8], [6, 8], [7, 10], [6, 8, 1]]) {
      const sign = isSigned ? planSign({ width, height }, 1, 56).high : 0;
      const { unit, choice, rows, cols, lines, roof, lamp } = planRoom({ width, height }, { wagons, shed, scale: 1, sign });
      const name = `${wagons} of ${shed} on ${width} × ${height}`;
      expect(rows.flat(), name).toEqual(Array.from({ length: wagons }, (_, i) => i));
      expect(cols * lines, name).toBeGreaterThanOrEqual(shed);
      for (const [i, row] of rows.entries()) expect(row.length * unit * (1 + GAP) + (i === 0 ? LOCO * unit : 0), name).toBeLessThanOrEqual(width - 16);
      expect(cols * choice * (1 + 2 * AROUND), name).toBeLessThanOrEqual(width - 16);
      expect(rows.length * unit * (TALL + 0.27) + lines * choice * (TALL + 2 * AROUND) + roof + lamp * 0.3 + 24 + sign, name).toBeLessThanOrEqual(height);
      // The longest trains need the smaller wagons, but nothing that a teacher does not ask for.
      expect(choice, name).toBeGreaterThanOrEqual(wagons < 7 && !sign ? 56 : 46);
    }
});

it('speaks Arabic with all vowel marks', () => {
  const words = [...Object.values(S), ...Object.values(NAMES), ...Object.values(PAPER)].map(({ ar }) => ar as string);
  expect(words.flatMap(unvowelledWords)).toEqual([]);
});
