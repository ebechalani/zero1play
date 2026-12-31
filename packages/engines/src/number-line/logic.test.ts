import { createRng, EMPTY_CATALOG, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { around, isWritten, lengthOf, marksOf, readTyped, showsNumber, typedAs } from './line.ts';
import { isRightPlace, numberLine, type PlaceRound, type ReadRound } from './logic.ts';
import { MOST_STONES, type JumpRound } from './pond.ts';
import { pondOf, shapeOf, valueAt, xOf } from './shape.ts';
import { isFair, toldAfter, type StreetRound } from './street.ts';

const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 80 }, (_, i) => i + 1);
const context = (difficulty: Difficulty, seed: number, rounds: number | null = null): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
  rules: { rounds, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const plan = <Round>(preset: object, difficulty: Difficulty, seed: number, rounds?: number) =>
  numberLine.plan(numberLine.schema.parse(preset), context(difficulty, seed, rounds)) as Round[];

/** Every level with every largest number and every kind of line that a teacher can choose. */
const wishes = (mode: string) =>
  [10, 20, 50, 100, 1000].flatMap((max) =>
    (['all', 'some', 'steps'] as const).flatMap((writing) => [false, true].map((tenths) => ({ mode, tenths, levels: { 1: { max, writing }, 2: { max, writing }, 3: { max, writing } } }))),
  );

describe('the street', () => {
  const streets = (preset: object = {}) => LEVELS.flatMap((level) => SEEDS.flatMap((seed) => plan<StreetRound>({ mode: 'neighbours', ...preset }, level, seed).map((round) => ({ level, round }))));
  const all = [
    ...streets(),
    ...[10, 20, 50, 100, 1000].flatMap((max) => streets({ levels: { 1: { max, houses: 3, gaps: 2 }, 2: { max, steps: [1, 2, 5, 10], houses: 4, gaps: 2 }, 3: { max, steps: [10], houses: 5 } } })),
  ];

  it('goes up in equal steps and stays below the largest number', () => {
    for (const { level, round: { houses, step } } of streets()) {
      houses.forEach((house, i) => expect(house).toBe(houses[0] + i * step));
      expect(houses[0]).toBeGreaterThan(0);
      expect(houses.at(-1)).toBeLessThanOrEqual([10, 100, 1000][level - 1]);
    }
  });
  it('shows its rule, and offers every missing number exactly once and no number that is written already', () => {
    for (const { round: { houses, gaps, choices } } of all) {
      expect(gaps.length === 1 || isFair(houses.length, gaps)).toBe(true);
      expect(houses.length - gaps.length).toBeGreaterThanOrEqual(1);
      expect(new Set(choices).size).toBe(choices.length);
      for (const gap of gaps) expect(choices.filter((choice) => choice === houses[gap])).toHaveLength(1);
      houses.forEach((house, i) => !gaps.includes(i) && expect(choices).not.toContain(house));
      expect(choices.length).toBeGreaterThan(gaps.length);
      expect(Math.min(...choices)).toBeGreaterThanOrEqual(0);
    }
  });
  it('is read out with the number that was found, and never takes long', () => {
    for (const { round: { houses, gaps } } of all)
      for (const gap of gaps) {
        const told = toldAfter(houses, gap);
        expect(told).toContain(houses[gap]);
        expect(told).toEqual(houses.slice(houses.indexOf(told[0]), houses.indexOf(told[0]) + told.length));
        expect(told.length).toBeLessThanOrEqual(houses.at(-1)! > 100 ? 2 : 4);
        expect(told.length).toBeGreaterThanOrEqual(2);
      }
  });
  it('asks for the number after, before and between, and at level 3 in steps', () => {
    const kinds = new Set(streets().filter(({ level }) => level === 1).map(({ round: { gaps: [gap] } }) => gap));
    expect([...kinds].sort()).toEqual([0, 1, 2]);
    const steps = new Set(streets().filter(({ level }) => level === 3).map(({ round }) => round.step));
    expect([...steps].sort((a, b) => a - b)).toEqual([1, 2, 5, 10]);
  });
});

describe('the ruler', () => {
  it('has marks that a phone has room for, and written numbers at its beginning and on its marks', () => {
    for (const mode of ['read', 'place']) {
      for (const wish of wishes(mode)) {
        for (const level of LEVELS) {
          for (const seed of SEEDS.slice(0, 12)) {
            for (const { line, value } of plan<ReadRound | PlaceRound>({ ...wish, levels: { ...wish.levels, 3: { ...wish.levels[3], open: false } } }, level, seed)) {
              const marks = marksOf(line);
              expect(marks.length).toBeLessThanOrEqual(21);
              expect(marks.length).toBeGreaterThanOrEqual(6);
              expect(marks.at(-1)).toBe(line.to);
              expect(line.written % line.step).toBe(0);
              expect(marks.filter((mark) => isWritten(line, mark)).length).toBeGreaterThanOrEqual(2);
              expect(marks).toContain(value);
              expect(value).not.toBe(line.from);
              expect(value).not.toBe(line.to);
              expect(line.to / line.per).toBeLessThanOrEqual(wish.tenths ? 10 : wish.levels[1].max);
            }
          }
        }
      }
    }
  });
  it('has every number at level 1, some at level 2, and other steps at level 3', () => {
    for (const seed of SEEDS) {
      for (const { line } of plan<ReadRound>({ mode: 'read' }, 1, seed)) expect([line.from, line.to, line.step, line.written]).toEqual([0, 10, 1, 1]);
      for (const { line, value } of plan<ReadRound>({ mode: 'read' }, 2, seed)) {
        expect([5, 10]).toContain(line.written / line.step);
        expect(isWritten(line, value)).toBe(false);
      }
      const hard = plan<ReadRound>({ mode: 'read' }, 3, seed);
      for (const { line } of hard) expect([2, 5, 25, 50]).toContain(line.step);
      expect(hard.slice(1).some(({ line }) => line.from > 0)).toBe(true);
    }
  });
  it('offers the right number once, among numbers of the line', () => {
    for (const wish of wishes('read')) {
      for (const level of LEVELS) {
        for (const seed of SEEDS.slice(0, 12)) {
          for (const { line, value, choices } of plan<ReadRound>(wish, level, seed)) {
            expect(choices.filter((choice) => choice === value)).toHaveLength(1);
            expect(new Set(choices).size).toBe(level === 1 ? 3 : 4);
            for (const choice of choices) expect(choice >= line.from && choice <= line.to).toBe(true);
          }
        }
      }
    }
  });
  it('is exact with marks: only the mark itself is right', () => {
    for (const level of [1, 2] as const) {
      for (const seed of SEEDS) {
        for (const round of plan<PlaceRound>({ mode: 'place' }, level, seed)) expect(marksOf(round.line).filter((mark) => isRightPlace(round, mark))).toEqual([round.value]);
      }
    }
  });
  it('does not give a hidden number away', () => {
    for (const seed of SEEDS) {
      for (const mode of ['read', 'place'] as const) {
        const hidden = plan<ReadRound | PlaceRound>({ mode }, 1, seed).filter(({ isHidden }) => isHidden);
        expect(hidden.length).toBeGreaterThan(0);
        for (const round of hidden) {
          const missing = marksOf(round.line).filter((mark) => !showsNumber(round, mark));
          expect(missing).toContain(round.value);
          if (mode === 'place') expect(missing.length).toBeGreaterThan(3);
          else expect(missing).toEqual([round.value]);
        }
      }
    }
  });
  it('is patient without marks, but never so much that a written number would be right', () => {
    for (const wish of wishes('place')) {
      for (const seed of SEEDS.slice(0, 30)) {
        for (const round of plan<PlaceRound>(wish, 3, seed)) {
          const { line, value, within } = round;
          expect(round.isOpen).toBe(true);
          expect(within / lengthOf(line)).toBeGreaterThanOrEqual(0.075);
          expect(within / lengthOf(line)).toBeLessThanOrEqual(0.1);
          expect(isRightPlace(round, value + within)).toBe(true);
          expect(isRightPlace(round, value - within)).toBe(true);
          expect(isRightPlace(round, value + within * 1.02)).toBe(false);
          for (const mark of marksOf(line)) if (isWritten(line, mark)) expect(isRightPlace(round, mark)).toBe(false);
          expect(Number.isInteger(value) && value > line.from && value < line.to).toBe(true);
        }
      }
    }
  });
  it('knows the marks beside a number, on a mark, between two marks and at the ends', () => {
    const line = { from: 200, to: 400, step: 25, written: 100, per: 1 } as const;
    expect(around(line, 250)).toEqual([225, 275]);
    expect(around(line, 260)).toEqual([250, 275]);
    expect(around(line, 200)).toEqual([225]);
    expect(around(line, 400)).toEqual([375]);
  });
  it('reads what was typed', () => {
    expect(typedAs(7, 10)).toBe('0,7');
    expect(typedAs(30, 10)).toBe('3');
    expect(typedAs(250, 1)).toBe('250');
    for (let value = 0; value <= 100; value++) expect(readTyped(typedAs(value, 10), 10)).toBe(value);
    expect(readTyped('3,0', 10)).toBe(30);
    expect(readTyped('3,', 10)).toBe(30);
    expect(readTyped('3,5', 1)).toBeNull();
    expect(readTyped(',5', 10)).toBeNull();
    expect(readTyped('', 1)).toBeNull();
  });
});

describe('the stones', () => {
  const ponds = [10, 20, 50, 100].flatMap((pond) => (['near', 'far', 'ten'] as const).flatMap((way) => [false, true].map((back) => ({ mode: 'jump', levels: { 1: { pond, way, back }, 2: { pond, way, back }, 3: { pond, way, back } } }))));
  it('lie so that the way can be jumped, with the right number among the choices', () => {
    for (const wish of [{ mode: 'jump' }, ...ponds]) {
      for (const level of LEVELS) {
        for (const seed of SEEDS.slice(0, 25)) {
          for (const { first, last, legs, way, answer } of plan<JumpRound>(wish, level, seed)) {
            expect(first).toBeGreaterThanOrEqual(0);
            expect(last - first + 1).toBeLessThanOrEqual(MOST_STONES);
            legs.forEach(({ from, to, jumps, choices }, i) => {
              for (const stone of [from, to]) expect(stone >= first && stone <= last).toBe(true);
              expect(Math.abs(to - from)).toBe(jumps);
              expect(jumps).toBeGreaterThan(0);
              expect(choices.filter((choice) => choice === jumps)).toHaveLength(1);
              expect(new Set(choices).size).toBe(choices.length);
              expect(Math.min(...choices)).toBeGreaterThan(0);
              if (answer === 'dice') expect(Math.max(...choices)).toBeLessThanOrEqual(6);
              if (i > 0) expect(from).toBe(legs[i - 1].to);
            });
            if (way === 'ten' && legs.length > 1) {
              expect(legs[0].to % 10).toBe(0);
              expect(legs[0].jumps).toBeLessThan(10);
            }
          }
        }
      }
    }
  });
  it('go over the ten in two parts at level 3, and both ways at level 2', () => {
    for (const seed of SEEDS) for (const { legs } of plan<JumpRound>({ mode: 'jump' }, 3, seed)) expect(legs).toHaveLength(2);
    const ways = new Set(SEEDS.flatMap((seed) => plan<JumpRound>({ mode: 'jump' }, 2, seed).map(({ legs: [{ from, to }] }) => to > from)));
    expect(ways.size).toBe(2);
    for (const seed of SEEDS) for (const { legs: [{ from, to }] } of plan<JumpRound>({ mode: 'jump' }, 1, seed)) expect(to).toBeGreaterThan(from);
  });
});

it('never asks the same twice in a row', () => {
  for (const mode of ['neighbours', 'read', 'place', 'jump']) {
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        const asked = plan<any>({ mode }, level, seed, 8).map((round) => JSON.stringify(round.legs?.map((leg: any) => [leg.from, leg.to]) ?? (round.gaps ? round.gaps.map((gap: number) => round.houses[gap]) : round.value)));
        asked.forEach((what, i) => i > 0 && expect(what, `${mode} ${level} ${seed}`).not.toBe(asked[i - 1]));
      }
    }
  }
});
it('says other words when the task is another one', () => {
  for (const mode of ['neighbours', 'place', 'jump']) {
    const config = numberLine.schema.parse({ mode });
    expect(numberLine.instructions(config, 1)).not.toEqual(numberLine.instructions(config, 3));
  }
});

describe('the room for a ruler and for stones', () => {
  const screens = [[330, 380], [360, 420], [360, 200], [300, 250], [560, 170], [1000, 560], [1500, 640]].map(([width, height]) => ({ width, height }));
  it('is enough on every screen: nothing is cut off, and numbers do not touch each other', () => {
    for (const size of screens) {
      for (const [level, seed] of [1, 2, 3].flatMap((level) => SEEDS.slice(0, 20).map((seed) => [level as Difficulty, seed] as const))) {
        for (const round of plan<ReadRound>({ mode: 'read' }, level, seed)) {
          const letters = String(round.line.to).length;
          const shape = shapeOf(size, { line: round.line, minGap: 14, letters, apart: round.line.written / round.line.step });
          expect(shape.top).toBeGreaterThanOrEqual(shape.flag);
          expect(shape.top + shape.thick + shape.tag).toBeLessThanOrEqual(size.height);
          expect(shape.font * letters * 0.6).toBeLessThan((shape.gap * round.line.written) / round.line.step);
          expect(shape.font).toBeGreaterThanOrEqual(12);
          expect(valueAt(shape, round.line, xOf(shape, round.line, round.value) + shape.gap * 0.4, false)).toBe(round.value);
        }
        for (const { line } of plan<PlaceRound>({ mode: 'place' }, level, seed)) {
          const { top, flag, lift, thick, tag } = shapeOf(size, { line, minGap: 20, letters: 3, apart: line.written / line.step, floats: true });
          // Smaller than this no flag can be read, so there it waits on the ruler.
          if (flag > 60) expect(top - lift - flag).toBeGreaterThanOrEqual(0);
          expect(top + thick + tag).toBeLessThanOrEqual(size.height);
        }
        for (const { first, last } of plan<JumpRound>({ mode: 'jump' }, level, seed)) {
          const pond = pondOf(size, last - first + 1);
          expect(pond.start - pond.stone / 2).toBeGreaterThanOrEqual(-1);
          expect(pond.level - pond.friend).toBeGreaterThanOrEqual(20);
          expect(pond.water.top + pond.water.height).toBeLessThanOrEqual(size.height);
          expect(pond.level + pond.zig + pond.stone * 0.54).toBeLessThan(size.height);
        }
      }
    }
  });
});
