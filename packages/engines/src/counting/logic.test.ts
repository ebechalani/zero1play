import { createRng, EMPTY_CATALOG, zResource, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { counting, type CountingConfig } from './logic.ts';

const time = '2026-01-01T00:00:00.000Z';
const APPLE = zResource.parse({
  id: 'apple', version: 1, kind: 'object', name: { en: 'apple', fr: 'pomme', ar: 'تُفَّاحَةٌ' }, category: 'food',
  image: { hash: 'a'.repeat(64), mime: 'image/svg+xml', bytes: 10 }, createdAt: time, updatedAt: time,
});
const context = (difficulty: Difficulty, seed: number, rules: Partial<PlanContext['rules']> = {}): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => (id === APPLE.id ? APPLE : undefined),
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
});
const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const CHOOSING = ['count', 'add', 'subtract'] as const;
const make = (config: object): CountingConfig => counting.schema.parse({ objects: [APPLE.id], ...config });
/** The rounds of many games. */
const games = (config: object, difficulty: Difficulty, rules?: Partial<PlanContext['rules']>) => SEEDS.map((seed) => counting.plan(make(config), context(difficulty, seed, rules)));
/** Every level the same. */
const always = (level: Partial<CountingConfig['levels'][1]>) => ({ levels: { 1: level, 2: level, 3: level } });
/** How often every value comes, as a share of all. */
const shares = (values: readonly number[]) => [...new Set(values)].sort((a, b) => a - b).map((value) => values.filter((each) => each === value).length / values.length);

describe('counting: numbers to choose from', () => {
  // Whoever notices that it is always the second one never has to count again.
  it.each(CHOOSING.flatMap((mode) => LEVELS.map((difficulty) => [mode, difficulty] as const)))('%s, level %i: the right one stands at every place, and at none too often', (mode, difficulty) => {
    const rounds = games({ mode }, difficulty).flat();
    const places = shares(rounds.map(({ choices, answer }) => choices.indexOf(answer)));
    const { length } = rounds[0].choices;
    expect(places).toHaveLength(length);
    expect(Math.min(...places), String(places)).toBeGreaterThan(0.6 / length);
    expect(Math.max(...places), String(places)).toBeLessThan(1.5 / length);
  });
  it('there are as many as the teacher set, however small the numbers are', () => {
    for (const mode of CHOOSING) {
      for (const { choices } of games({ mode, ...always({ min: 0, max: 1, choices: 6 }) }, 1).flat()) expect(choices).toHaveLength(6);
    }
  });
});

describe('counting: sums', () => {
  it.each((['add', 'subtract'] as const).flatMap((mode) => LEVELS.map((difficulty) => [mode, difficulty] as const)))('%s, level %i: no sum comes twice in a game, and no answer is a good guess', (mode, difficulty) => {
    const all = games({ mode }, difficulty);
    for (const rounds of all) expect(new Set(rounds.map(({ parts }) => String(parts))).size).toBe(rounds.length);
    const answers = shares(all.flat().map(({ answer }) => answer));
    expect(Math.max(...answers), String(answers)).toBeLessThan(1.7 / answers.length);
  });
  it('comes back to a sum only when all were there', () => {
    const [rounds] = games({ mode: 'add', ...always({ min: 2, max: 4, rounds: 12 }) }, 1);
    // 1+1, 1+2, 2+1, 1+3, 2+2, 3+1
    for (const half of [rounds.slice(0, 6), rounds.slice(6)]) expect(new Set(half.map(({ parts }) => String(parts))).size).toBe(6);
  });
  it('everything may leave where a teacher allows zero, and nowhere else', () => {
    const answers = (min: number) => games({ mode: 'subtract', ...always({ min, max: 5 }) }, 1).flat().map(({ answer }) => answer);
    expect(Math.min(...answers(0))).toBe(0);
    expect(Math.min(...answers(1))).toBe(1);
  });
});

describe('counting: what a teacher sets', () => {
  const setting = (id: string) => counting.settings.find((each) => each.id === id) as Extract<(typeof counting.settings)[number], { type: 'number' }>;

  it('rounds that are not mixed go from the smallest number upwards', () => {
    const numbers = (mode: string) => games({ mode, ...always({ min: 1, max: 6, rounds: 5 }) }, 1, { shuffle: false }).map((rounds) => rounds.map(({ answer }) => answer).join(' '));
    expect(new Set(numbers('count'))).toEqual(new Set(['1 2 3 4 5']));
    expect(new Set(numbers('collect'))).toEqual(new Set(['1 2 3 4 5']));
    expect(new Set(numbers('add'))).toEqual(new Set(['2 3 4 5 6']));
    expect(new Set(numbers('subtract'))).toEqual(new Set(['1 2 3 4 5']));
  });
  it('the studio shows the limits that the game uses', () => {
    for (const mode of ['count', 'collect', 'add', 'subtract'] as const) {
      const config = make({ mode, ...always({ min: 0, max: 1, rounds: 20 }) });
      const [min, max] = [setting('min').get(config, 1), setting('max').get(config, 1)];
      const numbers = SEEDS.flatMap((seed) => counting.plan(config, context(1, seed))).map(({ parts, answer }) => (mode === 'subtract' ? [parts[0], answer] : [answer])).flat();
      expect([Math.min(...numbers), Math.max(...numbers)], mode).toEqual([min, max]);
    }
  });
});
