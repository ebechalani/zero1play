import { createActivity, planActivity, type Activity, type Difficulty } from '@zero1/core';
import { CATALOG } from '@zero1/content';
import { ENGINES } from '@zero1/engines/logic.ts';
import { expect, it } from 'vitest';
import { instructionOf } from './game.ts';

const library = { resource: () => undefined, catalog: CATALOG };
const made = (templateId: string, change: Partial<Activity> = {}) => {
  const template = CATALOG.templates.find(({ id }) => id === templateId)!;
  const engine = ENGINES[template.engineId as keyof typeof ENGINES];
  return { ...createActivity({ engine, template, catalog: CATALOG, resources: [], lang: 'en', now: '2026-01-01T00:00:00.000Z', id: 'act_1' }), ...change };
};
/** What the friend asks for in every round, one after the other. */
const asked = (activity: Activity, difficulty: Difficulty) => {
  const { rounds, config } = planActivity(activity, ENGINES, library, { lang: 'en', numerals: 'western', difficulty, seed: 3 });
  return rounds.map((round) => instructionOf(activity, config, 'en', difficulty, round).en);
};

it('asks for what the round is about, in games that change between two tasks', () => {
  const said = asked(made('the-continents'), 2);
  expect(new Set(said).size).toBe(2);
  expect(said[0]).toBe('Put every piece in its place on the map.');
  expect(said[1]).toBe('Listen, and touch the right place.');
  expect(new Set(asked(made('roman-numerals'), 3)).size).toBe(2);
});

it('says the words of the author in every round', () => {
  const own = made('the-continents', { instructions: { en: 'Our big world!' } });
  expect(new Set(asked(own, 2))).toEqual(new Set(['Our big world!']));
});
