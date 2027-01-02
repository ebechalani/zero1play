import { createRng, EMPTY_CATALOG, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { fill, GATES, inputs, isSameTable, passes, settings, shines, ways, type Gate } from './gates.ts';
import { circuit, type CircuitRound, type GatesRound } from './logic.ts';

const context = (difficulty: Difficulty, seed: number, rules: Partial<PlanContext['rules']> = {}): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
});
const plan = (preset: object, difficulty: Difficulty, seed: number, rules = {}): CircuitRound[] => circuit.plan(circuit.schema.parse(preset), context(difficulty, seed, rules));
const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 50 }, (_, i) => i + 1);
const table = (gate: Gate) => settings(inputs(gate)).map((row) => Number(shines([{ gate, from: row.map((_, i) => ({ switch: i })) }], row))).join('');

describe('the doors', () => {
  it('follow the rules of logic', () => {
    // From 0 0 over 0 1 and 1 0 to 1 1.
    expect(Object.fromEntries(GATES.map((gate) => [gate, table(gate)]))).toEqual({ and: '0001', or: '0111', not: '10', xor: '0110', nand: '1110' });
    expect(passes('xor')).toEqual([[false, true], [true, false]]);
  });
  it('can stand in a row', () => {
    // "Not one and not the other" is the same as "not one or the other".
    const [a, b] = [{ switch: 0 }, { switch: 1 }];
    const nor = [{ gate: 'or' as const, from: [a, b] }, { gate: 'not' as const, from: [{ door: 0 }] }];
    const morgan = [{ gate: 'not' as const, from: [a] }, { gate: 'not' as const, from: [b] }, { gate: 'and' as const, from: [{ door: 0 }, { door: 1 }] }];
    expect(isSameTable(nor, morgan, 2)).toBe(true);
    expect(ways(nor, 2)).toEqual([[false, false]]);
  });
});

describe('rounds with doors', () => {
  it('start in the dark and can always be solved', () => {
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        for (const round of plan({ mode: 'gates' }, level, seed) as GatesRound[]) {
          const { nodes, switches, start, gap, choices } = round;
          expect(shines(nodes, start)).toBe(false);
          expect(start).toHaveLength(switches);
          const count = ways(nodes, switches).length;
          expect(count).toBeGreaterThan(0);
          if (gap === null) expect(count).toBeLessThanOrEqual(3);
          else {
            expect(choices.length).toBeGreaterThanOrEqual(2);
            expect(new Set(choices).size).toBe(choices.length);
            // Exactly one of the doors makes the table right.
            expect(choices.filter((gate) => isSameTable(fill(nodes, [gap], [gate]), nodes, switches))).toEqual([nodes[gap].gate]);
            for (const gate of choices) expect(inputs(gate)).toBe(nodes[gap].from.length);
          }
        }
      }
    }
  });
  it('begin with an easy door, and are not the same every day', () => {
    const doors = (level: Difficulty, seed: number, rules = {}) => (plan({ mode: 'gates' }, level, seed, rules) as GatesRound[]).map(({ nodes }) => nodes[0].gate);
    for (const level of [1, 2] as const) {
      const games = SEEDS.map((seed) => doors(level, seed));
      for (const [first, second] of games) expect([first, second].sort()).toEqual(['and', 'or']);
      expect(new Set(games.map((game) => game.join())).size).toBeGreaterThanOrEqual(4);
    }
    expect(doors(1, 1, { shuffle: false, rounds: 5 })).toEqual([...GATES]);
  });
  it('work with any doors that a teacher leaves', () => {
    for (const gate of GATES) {
      for (const ask of ['switches', 'doors', 'rows']) {
        const rounds = plan({ mode: 'gates', levels: { 1: { doors: [gate], ask } } }, 1, 3, { rounds: 12 }) as GatesRound[];
        expect(rounds).toHaveLength(12);
        for (const { nodes, start } of rounds) expect(shines(nodes, start)).toBe(false);
      }
    }
  });
});

describe('what the friend says', () => {
  it('is about the task of this very round', () => {
    for (const level of LEVELS) {
      for (const round of plan({ mode: 'gates' }, level, 2) as GatesRound[]) {
        expect(circuit.instructions(circuit.schema.parse({ mode: 'gates' }), level, round).en).toBe(round.ask === 'door' ? 'Which door fits the table?' : 'Find every way to light the lamp!');
      }
    }
  });
});

describe('a teacher who leaves too little', () => {
  const problems = (preset: object) => circuit.validate(circuit.schema.parse(preset), context(1, 1)).map(({ level, message }) => `${level}: ${message.en}`);
  it('is told what the game takes instead', () => {
    expect(problems({ mode: 'gates', levels: { 2: { doors: ['not'] } } })).toEqual([expect.stringMatching(/^warning: Level 2: .* NOT alone/)]);
    expect(problems({ mode: 'light', levels: { 1: { tasks: [] } } })).toEqual([expect.stringMatching(/^warning: Level 1: nothing is chosen/)]);
    expect(problems({ mode: 'free', levels: { 3: { parts: ['wire', 'lamp'] } } })).toEqual([expect.stringMatching(/^warning: Level 3 begins with an empty board/)]);
  });
  it('and hears nothing when everything is fine', () => {
    for (const mode of ['light', 'gates', 'free']) expect(problems({ mode })).toEqual([]);
    expect(problems({ mode: 'gates', levels: { 1: { doors: ['not'] } } })).toEqual([]);
  });
});

describe('the plan', () => {
  it('has as many rounds as asked for, and every task once before one comes again', () => {
    for (const level of LEVELS) {
      const tasks = (rounds: number | null) => plan({}, level, 5, { rounds }).map((round) => (round.mode === 'light' ? round.task : ''));
      expect(new Set(tasks(null)).size).toBe(tasks(null).length);
      expect(tasks(12)).toHaveLength(12);
    }
  });
  it('falls back to the usual things when a list is empty', () => {
    const empty = { tasks: [], doors: [], parts: [] };
    for (const mode of ['light', 'gates', 'free']) expect(plan({ mode, levels: { 1: empty } }, 1, 1)).toHaveLength(4);
  });
});
