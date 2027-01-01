import { createRng, EMPTY_CATALOG, type Difficulty, type Rules as ActivityRules } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { lineRules, linesOf, startOf, type LineState, type Shape } from './board.ts';
import { bestMove, kinder } from '../kit/match/search.ts';
import { shapeOf, strengthOf } from './friends.ts';
import { lineUp, type LineUpRound } from './logic.ts';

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

describe('a child against the friend', () => {
  /** Sees its own win and a threat as often as said, and otherwise plays anywhere. Returns the part of the matches it wins, without the draws. */
  function wins(round: Pick<LineUpRound, 'mode' | 'cols' | 'rows' | 'friend'>, [sees, blocks]: readonly [number, number], losses: number, matches: number) {
    const shape = shapeOf(round as LineUpRound);
    const rules = lineRules(shape);
    let [won, lost] = [0, 0];
    for (let match = 0; match < matches; match++) {
      const [child, friend] = [createRng(match * 7 + 2), createRng(match * 7 + 1)];
      const winning = (state: LineState) => rules.moves(state).find((move) => rules.outcome(rules.play(state, move)) === state.turn);
      const choose = (state: LineState) => {
        const mine = child.next() < sees ? winning(state) : undefined;
        const theirs = child.next() < blocks ? winning({ ...state, turn: 1 }) : undefined;
        return mine ?? theirs ?? child.pick(rules.moves(state));
      };
      let state = startOf(shape, (match % 2) as 0 | 1);
      while (rules.outcome(state) === null) state = rules.play(state, state.turn === 0 ? choose(state) : bestMove(rules, state, kinder(strengthOf(round as LineUpRound, match % 3, 3), losses), friend).move);
      if (rules.outcome(state) === 0) won++;
      else if (rules.outcome(state) === 1) lost++;
    }
    return won / (won + lost);
  }
  const CARELESS = [0.6, 0.3] as const;
  const CAREFUL = [0.95, 0.85] as const;
  it('wins about half of the matches at level 1, also when it is careless', () => {
    for (const [round, matches] of [[{ mode: 'three', cols: 3, rows: 3, friend: 'careless' }, 300], [{ mode: 'four', cols: 6, rows: 5, friend: 'careless' }, 80]] as const) {
      expect(wins(round, CARELESS, 0, matches)).toBeGreaterThan(0.45);
      expect(wins(round, CARELESS, 0, matches)).toBeLessThan(0.7);
    }
  }, 60_000);
  it('can win four in a row at level 2 when it is careful, and more easily after a lost match', () => {
    const round = { mode: 'four', cols: 7, rows: 6, friend: 'attentive' } as const;
    const first = wins(round, CAREFUL, 0, 40);
    expect(first).toBeGreaterThan(0.2);
    expect(wins(round, CAREFUL, 1, 40)).toBeGreaterThan(first);
  }, 60_000);
});
