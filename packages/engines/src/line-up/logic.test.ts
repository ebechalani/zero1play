import { createRng, EMPTY_CATALOG, type Difficulty, type Rules as ActivityRules } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { lineRules, linesOf, startOf, type LineState, type Shape } from './board.ts';
import { shapeOf } from './friends.ts';
import { lineUp } from './logic.ts';

const SHAPES: Shape[] = [
  { cols: 3, rows: 3, need: 3, falls: false },
  { cols: 6, rows: 5, need: 4, falls: true },
  { cols: 7, rows: 6, need: 4, falls: true },
];

describe('the boards', () => {
  it('know every row, column and slope', () => {
    expect(SHAPES.map((shape) => linesOf(shape).length)).toEqual([8, 39, 69]);
    for (const shape of SHAPES) {
      const lines = linesOf(shape);
      expect(new Set(lines.map((line) => [...line].sort((a, b) => a - b).join())).size).toBe(lines.length);
      for (const line of lines) {
        const steps = new Set(line.slice(1).map((cell, i) => `${(cell % shape.cols) - (line[i]! % shape.cols)} ${Math.floor(cell / shape.cols) - Math.floor(line[i]! / shape.cols)}`));
        expect(steps.size).toBe(1);
      }
    }
  });
  it('end as they should in hundreds of matches played at random', () => {
    for (const shape of SHAPES) {
      const rules = lineRules(shape);
      const lines = linesOf(shape);
      const winners = ({ cells }: LineState) => new Set(lines.filter((line) => cells[line[0]!] !== '.' && line.every((cell) => cells[cell] === cells[line[0]!])).map((line) => Number(cells[line[0]!])));
      for (let seed = 1; seed <= 200; seed++) {
        const rng = createRng(seed);
        let state = startOf(shape, (seed % 2) as 0 | 1);
        while (rules.outcome(state) === null) {
          expect(winners(state).size).toBe(0);
          expect(rules.moves(state).length).toBeGreaterThan(0);
          const next = rules.play(state, rng.pick(rules.moves(state)));
          expect(next.turn).not.toBe(state.turn);
          expect([...next.cells].filter((cell, i) => cell !== state.cells[i])).toEqual([String(state.turn)]);
          // Nothing hangs in the air.
          if (shape.falls) for (let cell = 0; cell < next.cells.length - shape.cols; cell++) if (next.cells[cell] !== '.') expect(next.cells[cell + shape.cols]).not.toBe('.');
          state = next;
        }
        const outcome = rules.outcome(state);
        expect(winners(state)).toEqual(new Set(outcome === 'draw' ? [] : [outcome]));
        if (outcome === 'draw') expect(state.cells).not.toContain('.');
        else expect(rules.winning(state).length).toBeGreaterThanOrEqual(shape.need);
        expect(rules.judge(state, 0) + rules.judge(state, 1)).toBeCloseTo(0);
      }
    }
  });
  it('refuse a full place and a full column', () => {
    const [three, , four] = SHAPES.map((shape) => ({ rules: lineRules(shape), start: startOf(shape, 0) }));
    expect(() => three!.rules.play(three!.rules.play(three!.start, 4), 4)).toThrow();
    let state = four!.start;
    for (let i = 0; i < 6; i++) state = four!.rules.play(state, 2);
    expect(four!.rules.moves(state)).not.toContain(2);
    expect(four!.rules.landing(state, 2)).toBeNull();
  });
});

describe('the rounds', () => {
  const plan = (preset: object, difficulty: Difficulty, rules: Partial<ActivityRules> = {}) =>
    lineUp.plan(lineUp.schema.parse(preset), { lang: 'en', numerals: 'western', difficulty, rng: createRng(5), catalog: EMPTY_CATALOG, resource: () => undefined, rules: { rounds: null, ...rules } as ActivityRules });
  it('are as many as fit the game, unless a teacher says so', () => {
    expect(([1, 2, 3] as const).map((level) => plan({ mode: 'three' }, level).length)).toEqual([3, 3, 3]);
    expect(([1, 2, 3] as const).map((level) => plan({ mode: 'four' }, level).length)).toEqual([1, 2, 2]);
    expect(plan({ mode: 'four' }, 1, { rounds: 5 })).toHaveLength(5);
  });
  it('have the size and the friend of their level', () => {
    expect(([1, 2, 3] as const).map((level) => shapeOf(plan({ mode: 'four' }, level)[0]!))).toEqual([
      { cols: 6, rows: 5, need: 4, falls: true }, { cols: 7, rows: 6, need: 4, falls: true }, { cols: 7, rows: 6, need: 4, falls: true },
    ]);
    expect(plan({ mode: 'three' }, 3).map(({ friend, begins }) => `${friend} ${begins}`)).toEqual(['strong child', 'strong friend', 'strong child']);
    expect(new Set(plan({}, 2).map(({ seed }) => seed)).size).toBe(3);
  });
});
