import { createRng, type Rules } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { pattern, PATTERN_TYPES, zPatternConfig, type PatternRound } from './logic.ts';

interface Play {
  seed: number;
  difficulty?: 1 | 2 | 3;
  rules?: Partial<Rules>;
  /** What the pictures are called. Otherwise like themselves. */
  names?: Record<string, string>;
}
const context = ({ seed, difficulty = 1, rules, names = {} }: Play) =>
  ({ lang: 'en', rng: createRng(seed), rules: { shuffle: true, ...rules }, difficulty, resource: (id: string) => ({ id, name: { en: names[id] ?? id } }) }) as never;
/** The rounds of one game with six pictures, as the player plans them. */
const game = (config: object, play: Play): PatternRound[] => pattern.plan(zPatternConfig.parse({ items: [...'uvwxyz'], ...config }), context(play));
const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
const kindsOf = ({ cells }: PatternRound) => [...new Set(cells)];

describe('a row', () => {
  const rows = (['continue', 'missing'] as const).flatMap((mode) => PATTERN_TYPES.flatMap((type) => [1, 2, 3, 4].map((gaps) => [mode, type, gaps] as const)));

  /** What belongs into the gaps if this rule puts the same picture into every place of a group. Null when what can be seen says something else, or not enough. */
  const answerBy = ({ cells, gaps }: PatternRound, groupOf: (place: number) => number): string | null => {
    const groups = new Map<number, Set<string>>(cells.map((_, place) => [groupOf(place), new Set()]));
    cells.forEach((cell, place) => !gaps.includes(place) && groups.get(groupOf(place))!.add(cell));
    return [...groups.values()].every(({ size }) => size === 1) ? gaps.map((gap) => [...groups.get(groupOf(gap))!][0]).join() : null;
  };

  it.each(rows)('has one right answer, whatever somebody sees in it: %s %s with %i empty places', (mode, type, gaps) => {
    for (const seed of seeds) {
      const [round] = game({ mode, levels: { 1: { types: [type], gaps, rounds: 1 } } }, { seed });
      const right = round.gaps.map((gap) => round.cells[gap]).join();
      const repeating = Array.from({ length: Math.floor(round.cells.length / 2) }, (_, i) => answerBy(round, (place) => place % (i + 1)));
      // Only a row with both ends can look the same from both of them.
      const mirrored = mode === 'missing' ? answerBy(round, (place) => Math.min(place, round.cells.length - 1 - place)) : null;
      for (const answer of [...repeating, mirrored]) expect(answer ?? right, `${round.cells} without ${round.gaps}`).toBe(right);
    }
  });

  it.each(PATTERN_TYPES.filter((type) => type !== 'ABCD'))('of the kind %s does not always go on with its beginning', (type) => {
    const copies = seeds.filter((seed) => {
      const [{ cells, gaps }] = game({ levels: { 1: { types: [type], gaps: 2, rounds: 1 } } }, { seed });
      return gaps.every((gap, i) => cells[gap] === cells[i]);
    });
    expect(copies.length / seeds.length).toBeLessThan(0.7);
  });
});

describe('a game', () => {
  it.each([1, 2, 3] as const)('shows no row twice, and other pictures in the next one: level %i', (difficulty) => {
    for (const seed of seeds) {
      const rounds = game({}, { seed, difficulty });
      expect(new Set(rounds.map(({ cells }) => cells[0])).size).toBe(rounds.length);
      expect(new Set(rounds.flatMap(kindsOf)).size).toBe(6);
      rounds.slice(1).forEach((round, i) => expect(kindsOf(round).toSorted()).not.toEqual(kindsOf(rounds[i]).toSorted()));
    }
  });

  it('keeps the order of the teacher when nothing is to be mixed', () => {
    for (const seed of seeds) {
      const rounds = game({}, { seed, difficulty: 2, rules: { shuffle: false } });
      expect(rounds.map(({ type }) => type)).toEqual(['AB', 'AAB', 'ABB', 'AB', 'AAB']);
      expect(rounds.map((round) => kindsOf(round).join(''))).toEqual(['uv', 'vw', 'wx', 'xy', 'yz']);
    }
  });

  it('keeps pictures with the same name apart as long as there are others', () => {
    const names = { v: 'U', x: 'w' };
    for (const seed of seeds) {
      for (const { choiceIds } of game({ levels: { 1: { types: ['ABC'], choices: 4 } } }, { seed, names })) {
        expect(new Set(choiceIds.map((id) => ({ v: 'u', x: 'w' })[id] ?? id)).size).toBe(4);
      }
      expect(game({ items: ['u', 'v'] }, { seed, names })).toHaveLength(5);
    }
    expect(pattern.validate(zPatternConfig.parse({ items: ['u', 'v', 'y'] }), context({ seed: 1, names }))).toMatchObject([{ level: 'warning', resourceId: 'v' }]);
  });
});
