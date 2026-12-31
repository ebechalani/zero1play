import { createRng, EMPTY_CATALOG, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { isThere, lanesOf } from './lanes.ts';
import { columns, moreSums, type ColumnsRound } from './logic.ts';
import { columnsOf, digitAt, freeCells, lengthOf, readSum, resultOf, signsOf, stepsOf, thoughtOf, WAYS, type Cell, type Sum, type Way } from './sum.ts';

const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 150 }, (_, i) => i + 1);
const context = (difficulty: Difficulty, seed: number, rules: Partial<PlanContext['rules']> = {}): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
});
const plan = (preset: object, difficulty: Difficulty, seed: number, rules = {}): ColumnsRound[] => columns.plan(columns.schema.parse(preset), context(difficulty, seed, rules));
const all = (preset: object, difficulty: Difficulty) => SEEDS.flatMap((seed) => plan(preset, difficulty, seed));
const TIMES = { mode: 'times', levels: { 2: { digits: 2 }, 3: { digits: 3 } } };
const everything = [{ mode: 'plus' }, { mode: 'minus' }, TIMES].flatMap((preset) => LEVELS.flatMap((level) => all(preset, level)));
/** Every size that a teacher can choose, at every level. */
const wishes = (['plus', 'minus', 'times'] as const).flatMap((mode) =>
  [2, 3, 4].flatMap((digits) => [false, true].flatMap((carry) => [false, true].map((three) => ({ mode, levels: Object.fromEntries(LEVELS.map((n) => [n, { digits, carry, three }])) })))),
);
const wished = wishes.flatMap((preset) => LEVELS.flatMap((level) => SEEDS.slice(0, 12).flatMap((seed) => plan(preset, level, seed).map((round) => ({ round, digits: preset.levels[1].digits, carry: preset.levels[1].carry })))));
const passing = (sum: Sum) => columnsOf(sum).filter(({ passes }) => passes > 0);

describe('the sums', () => {
  it('are easy at level 1: two digits, and nothing is carried or borrowed', () => {
    for (const mode of ['plus', 'minus', 'times']) {
      for (const round of all({ mode }, 1)) {
        expect(passing(round)).toEqual([]);
        expect(lengthOf(round.numbers[0])).toBe(2);
        expect(lengthOf(resultOf(round))).toBe(2);
      }
    }
  });
  it('always need a carried digit or a ten at level 2, with two and three digits', () => {
    for (const preset of [{ mode: 'plus' }, { mode: 'minus' }, TIMES]) {
      const rounds = all(preset, 2);
      for (const round of rounds) {
        expect(passing(round).length).toBeGreaterThan(0);
        expect(round.numbers).toHaveLength(2);
        expect(resultOf(round)).toBeLessThan(1000);
        // No zero has to give a ten away.
        if (round.mode === 'minus') expect(String(round.numbers[0])).not.toContain('0');
      }
      expect(new Set(rounds.map(({ numbers }) => lengthOf(numbers[0])))).toEqual(new Set(preset === TIMES ? [2] : [2, 3]));
    }
  });
  it('have three or four digits or three numbers at level 3', () => {
    const plus = all({ mode: 'plus' }, 3);
    for (const { numbers } of plus) expect(Math.max(...numbers.map(lengthOf))).toBeGreaterThanOrEqual(3);
    expect(plus.some(({ numbers }) => numbers.length === 3)).toBe(true);
    expect(plus.some(({ numbers }) => lengthOf(numbers[0]) === 4)).toBe(true);
    const minus = all({ mode: 'minus' }, 3);
    for (const round of minus) expect(passing(round).length).toBeGreaterThan(0);
    // Sometimes a ten has to come from further away.
    expect(minus.some((round) => stepsOf(round, 'regroup').some(({ kind, value, place }) => kind === 'over' && value === 9 && digitAt(round.numbers[0], place) === 0))).toBe(true);
    for (const { numbers } of all(TIMES, 3)) expect(lengthOf(numbers[0])).toBe(3);
  });
  it('get larger within a level, and none comes twice', () => {
    for (const seed of SEEDS) {
      const rounds = plan({ mode: 'plus' }, 2, seed);
      expect(lengthOf(rounds[0].numbers[0])).toBe(2);
      expect(lengthOf(rounds.at(-1)!.numbers[0])).toBe(3);
      expect(new Set(rounds.map(({ numbers }) => numbers.join())).size).toBe(rounds.length);
    }
  });
  it('keep to every wish of a teacher', () => {
    for (const { round, digits, carry } of wished) {
      expect(Math.max(...round.numbers.map(lengthOf))).toBeLessThanOrEqual(digits);
      expect(passing(round).length > 0, `${round.mode} ${round.numbers}`).toBe(carry);
      expect(resultOf(round)).toBeGreaterThan(0);
    }
  });
});

/** Does what a child does with a pencil, knowing only the digits that stand on the paper. */
function workOut({ mode, numbers }: Sum, way: Way, steps: Cell[]): number {
  const paper = new Map<string, number>();
  const at = (kind: string, place: number) => paper.get(`${kind}-${place}`);
  const above = (place: number) => at('over', place) ?? digitAt(numbers[0], place);
  let result = 0;
  for (const { id, kind, place, value } of steps) {
    let expected: number;
    if (kind === 'carry' || kind === 'ten' || kind === 'below') expected = value!;
    else if (kind === 'over') {
      const digit = digitAt(numbers[0], place);
      // A ten can be given away by a digit, or by a zero that has just been given one.
      expect(digit > 0 || at('over', place + 1) !== undefined).toBe(true);
      expected = digit > 0 ? digit - 1 : 9;
    } else if (mode === 'minus') {
      const isGiven = way === 'add' ? at('ten', place) === 1 : at('over', place + 1) !== undefined && above(place) < digitAt(numbers[1], place);
      expected = above(place) + (isGiven ? 10 : 0) - digitAt(numbers[1], place) - (way === 'add' ? (at('below', place) ?? 0) : 0);
    } else {
      const column = (p: number) => (at('carry', p) ?? 0) + (mode === 'times' ? digitAt(numbers[0], p) * numbers[1] : numbers.reduce((sum, number) => sum + digitAt(number, p), 0));
      const longest = Math.max(...(mode === 'times' ? [numbers[0]] : numbers).map(lengthOf));
      expected = place < longest ? column(place) % 10 : Math.floor(column(place - 1) / 10);
    }
    expect(value, `${numbers} ${way} ${id}`).toBe(expected);
    expect(expected).toBeGreaterThanOrEqual(0);
    expect(expected).toBeLessThanOrEqual(9);
    paper.set(id, expected);
    if (kind === 'result') result += expected * 10 ** place;
  }
  return result;
}

const some = [...everything, ...wished.map(({ round }) => round), ...['1000-1', '1000-999', '5005-7', '100-100', '7-7', '9999+9999+9999', '9999x9', '7x8', '1001-2', '604-108'].map((line) => readSum(line)!)];

describe('the steps', () => {
  it('lead to the right result in both ways, each digit once', () => {
    for (const sum of some) {
      for (const way of WAYS) {
        const steps = stepsOf(sum, way);
        expect(workOut(sum, way, steps)).toBe(resultOf(sum));
        expect(new Set(steps.map(({ id }) => id)).size).toBe(steps.length);
        const results = steps.filter(({ kind }) => kind === 'result');
        expect(results.map(({ value, place }) => value! * 10 ** place).reduce((a, b) => a + b)).toBe(resultOf(sum));
        // At most eight questions.
        expect(results.length).toBe(lengthOf(resultOf(sum)));
        expect(results.length).toBeLessThanOrEqual(5);
        expect(steps.map(({ column }) => column)).toEqual(steps.map(({ column }) => column).sort((a, b) => a - b));
      }
    }
  });
  it('are the same digits when a child works alone', () => {
    for (const sum of some) {
      for (const way of WAYS) {
        const cells = freeCells(sum, way);
        expect(new Set(cells.map(({ id }) => id)).size).toBe(cells.length);
        for (const step of stepsOf(sum, way)) expect(cells.find(({ id }) => id === step.id)?.value).toBe(step.value);
        for (const { kind, needed } of cells) expect(needed).toBe(kind === 'result');
      }
    }
  });
  it('come with a hint whose sum is right', () => {
    for (const sum of some) {
      for (const way of WAYS) {
        for (const step of stepsOf(sum, way)) {
          const thought = thoughtOf(sum, way, step);
          const { parts, total } = thought;
          // As it is shown and spoken: one part after the other, each with the sign in front of it.
          const signs = signsOf(thought);
          expect(parts.reduce((sum, part, i) => (signs[i] === 'plus' ? sum + part : signs[i] === 'minus' ? sum - part : sum * part))).toBe(total);
          if (step.kind === 'result') expect(step.place === step.column ? total % 10 : Math.floor(total / 10)).toBe(step.value);
          if (step.kind === 'carry') expect(Math.floor(total / 10)).toBe(step.value);
          if (step.kind === 'over') expect(total).toBe(step.value);
        }
      }
    }
  });
});

describe('the blocks', () => {
  const worth = (sum: Sum, way: Way, done: Set<string>, active: number | null) =>
    lanesOf(sum, way, done, active).map(({ groups }) => groups.map((group) => group.filter(isThere).length));
  const value = (counts: number[]) => counts.reduce((sum, count, place) => sum + count * 10 ** place, 0);
  const few = some.filter((_, i) => i % 7 === 0);

  it('show the result in the end, one lane for each digit', () => {
    for (const sum of few) {
      for (const way of WAYS) {
        const lanes = worth(sum, way, new Set(stepsOf(sum, way).map(({ id }) => id)), null);
        expect(lanes.map(([above]) => above).slice(0, lengthOf(resultOf(sum))), `${sum.mode} ${sum.numbers} ${way}`).toEqual([...String(resultOf(sum))].reverse().map(Number));
        expect(lanes.flatMap((groups) => groups.slice(1)).every((count) => count === 0)).toBe(true);
      }
    }
  });
  it('are worth the same after every ten that is bundled or broken, and never fewer than are taken away', () => {
    for (const sum of few) {
      for (const way of WAYS) {
        const steps = stepsOf(sum, way);
        for (let i = 0; i <= steps.length; i++) {
          const done = new Set(steps.slice(0, i).map(({ id }) => id));
          const lanes = worth(sum, way, done, steps[i]?.column ?? null);
          const [above, below] = [value(lanes.map(([count]) => count)), value(lanes.map(([, count = 0]) => count))];
          const isBetween = steps[i]?.kind === 'below';
          if (sum.mode !== 'minus') expect(above).toBe(resultOf(sum));
          else if (way === 'regroup') {
            const taken = steps.slice(0, i).filter(({ kind }) => kind === 'result').reduce((all, { place }) => all + digitAt(sum.numbers[1], place) * 10 ** place, 0);
            if (i < steps.length) expect(above).toBe(sum.numbers[0] - taken);
          } else if (!isBetween) expect(above - below).toBe(resultOf(sum));
          for (const { groups } of lanesOf(sum, way, done, steps[i]?.column ?? null)) expect(new Set(groups.flat().map(({ id }) => id)).size).toBe(groups.flat().length);
        }
      }
    }
  });
});

describe('sums of a teacher', () => {
  it('are read as people write them', () => {
    expect(readSum(' 345 + 278 ')).toEqual({ mode: 'plus', numbers: [345, 278] });
    expect(readSum('12+34+56 =')).toEqual({ mode: 'plus', numbers: [12, 34, 56] });
    expect(readSum('52 − 17')).toEqual({ mode: 'minus', numbers: [52, 17] });
    expect(readSum('3 x 24')).toEqual({ mode: 'times', numbers: [24, 3] });
    expect(readSum('٥٢ - ١٧')).toEqual({ mode: 'minus', numbers: [52, 17] });
    for (const line of ['', '17 - 52', '24 × 35', '12345 + 1', '3 + ', 'cow', '1+2+3+4', '20 : 4', '0 + 5']) expect(readSum(line), line).toBeNull();
  });
  it('are played instead of invented ones, in their order when a teacher wants that', () => {
    const own = ['52 - 17', 'cow', '24 x 3'];
    expect(plan({ own }, 1, 5, { shuffle: false }).map(({ mode, numbers }) => [mode, ...numbers])).toEqual([['minus', 52, 17], ['times', 24, 3]]);
    expect(plan({ own }, 1, 5, { rounds: 5 })).toHaveLength(5);
    const issues = (lines: string[]) => columns.validate(columns.schema.parse({ own: lines }), context(1, 1)).map(({ level }) => level);
    expect(issues(own)).toEqual(['warning']);
    expect(issues(['cow'])).toEqual(['error']);
    expect(plan({ own: ['cow'] }, 1, 1)).toEqual([]);
  });
  it('can be made in any number for paper', () => {
    const config = columns.schema.parse({ mode: 'minus' });
    for (const seed of SEEDS) expect(new Set(moreSums(config, config.levels[1], 1, seed, 12).map(({ numbers }) => numbers.join())).size).toBe(12);
  });
});
