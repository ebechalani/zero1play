import { describe, expect, it } from 'vitest';
import { EMPTY_CATALOG, zActivity, zSequence, type Activity, type Library } from '@zero1/core';
import { inBrowsingOrder, isFiltered, LESSON_KIND, matches, NO_FILTER, searchText, STORY_KIND } from './activity-filter.ts';

const activity = (id: string, change: Partial<Activity> = {}): Activity =>
  zActivity.parse({
    schema: 1, id, version: 1, engine: { id: 'memory', version: '1.0.0' }, title: { en: 'Farm pairs', fr: 'Paires de la ferme', ar: 'أَزْوَاجُ الْمَزْرَعَةِ' },
    config: {}, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', ...change,
  });
const world = (id: string, order: number, en: string) => ({ id, name: { en }, order }) as Library['catalog']['worlds'][number];
const library = {
  catalog: { ...EMPTY_CATALOG, worlds: [world('logic-lab', 2, 'Logic Lab'), world('number-kingdom', 1, 'Number Kingdom')], skills: [{ id: 'visual-memory', name: { en: 'Visual memory', fr: 'Mémoire visuelle' } }] },
  resource: (id: string) => (id === 'cow' ? { name: { en: 'cow', fr: 'vache', ar: 'بَقَرَةٌ' } } : undefined),
} as unknown as Library;

describe('searching for activities', () => {
  const farm = activity('farm', { worldId: 'logic-lab', skills: ['visual-memory'], ageRange: [3, 6] });
  const text = searchText(farm, library, ['cow', 'gone']);
  const find = (change: Partial<typeof NO_FILTER>) => matches(farm, text, { ...NO_FILTER, ...change });

  it('finds titles, worlds, skills and pictures in every language', () => {
    for (const words of ['farm', 'FERME', 'logic', 'memoire', 'vache', 'بقرة', 'المزرعة', 'cow farm', '']) expect(find({ words }), words).toBe(true);
    for (const words of ['horse', 'farm horse']) expect(find({ words }), words).toBe(false);
  });
  it('combines world, kind and age', () => {
    expect(find({ worldId: 'logic-lab', engineId: 'memory', age: 6 })).toBe(true);
    expect(find({ worldId: 'number-kingdom' })).toBe(false);
    expect(find({ engineId: 'sorting' })).toBe(false);
    expect(find({ age: 7 })).toBe(false);
  });
  it('finds lessons as a kind of their own, which belong to no world', () => {
    const lesson = zSequence.parse({ schema: 1, id: 'week', version: 1, title: { en: 'A week' }, steps: [], ageRange: [4, 6], createdAt: farm.createdAt, updatedAt: farm.updatedAt });
    const shows = (change: Partial<typeof NO_FILTER>) => matches(lesson, searchText(lesson, library, ['cow']), { ...NO_FILTER, ...change });
    expect(shows({ engineId: LESSON_KIND, words: 'vache week', age: 5 })).toBe(true);
    for (const change of [{ engineId: STORY_KIND }, { engineId: 'memory' }, { worldId: 'logic-lab' }, { age: 7 }]) expect(shows(change)).toBe(false);
  });
  it('knows when nothing is filtered', () => {
    expect(isFiltered(NO_FILTER)).toBe(false);
    expect(isFiltered({ ...NO_FILTER, words: '  ' })).toBe(false);
    expect(isFiltered({ ...NO_FILTER, age: 3 })).toBe(true);
  });
});

it('shows the chosen language first and follows the worlds and their paths', () => {
  const list = [
    activity('free'),
    activity('arabic', { languages: ['ar'], worldId: 'number-kingdom' }),
    activity('logic', { worldId: 'logic-lab' }),
    activity('last', { worldId: 'number-kingdom', mastery: true, order: 0 }),
    activity('second', { worldId: 'number-kingdom', order: 2 }),
    activity('first', { worldId: 'number-kingdom', order: 1 }),
  ];
  expect(list.sort(inBrowsingOrder(library, 'en')).map(({ id }) => id)).toEqual(['first', 'second', 'last', 'logic', 'free', 'arabic']);
});
