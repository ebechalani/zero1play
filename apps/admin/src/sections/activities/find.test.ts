import { describe, expect, it } from 'vitest';
import type { AdminItem, SaveInput } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { game, openWorkspace, picture, words } from '../../test-kit.tsx';
import { broughtAlong, createFinder, EVERYTHING, hasNoHome, isFiltered, NO_WORLD, type Search } from './find.ts';

const world = (id: string, order: number) => ({ kind: 'world', id, data: { id, name: words(id), order, color: '#2563EB' }, status: 'published', inCore: true, baseVersion: null }) as unknown as SaveInput;
const ready = (input: SaveInput, inCore = true): SaveInput => ({ ...input, status: 'published', inCore });

const workspace = await openWorkspace([
  world('sea', 2),
  world('farm', 1),
  picture('cow', { name: { en: 'cow', fr: 'vache' } }),
  picture('hen'),
  ready(game('waves', ['cow', 'hen'], { worldId: 'sea', order: 0, languages: ['en'], ageRange: [3, 5], isNew: true })),
  ready(game('barn', ['cow', 'hen'], { worldId: 'farm', order: 5, title: { en: 'Barn', ar: 'حَظِيرَة' }, languages: ['en', 'ar'], ageRange: [3, 5], createdAt: '2026-02-01T00:00:00.000Z' })),
  ready(game('field', ['hen', 'hen'], { worldId: 'farm', order: 2, languages: ['fr'], ageRange: [6, 9] }), false),
  game('attic', ['hen', 'hen'], { worldId: null, languages: ['fr'], ageRange: [6, 9] }),
]);
const find = createFinder();
const games = workspace.all('activity');
const ids = (search: Partial<Search>, more: { releasedAt?: string; brought?: ReadonlySet<string> } = {}) =>
  find(games, { ...EVERYTHING, ...search }, {
    library: workspace.library,
    engines: ENGINES,
    lang: 'en',
    releasedAt: more.releasedAt,
    brought: more.brought ?? new Set(),
    checks: new Map([['barn', { issues: [], drafts: ['cow'] }], ['waves', { issues: [], drafts: [] }]]),
  }).map(({ id }) => id);

describe('finding games', () => {
  it('follows the worlds and their paths, and games without a world come last', () => expect(ids({})).toEqual(['field', 'barn', 'waves', 'attic']));
  it('searches titles, pictures and ids in every language', () => {
    expect(ids({ words: 'vache' })).toEqual(['barn', 'waves']);
    expect(ids({ words: 'حظيرة' })).toEqual(['barn']);
    expect(ids({ words: 'BARN cow' })).toEqual(['barn']);
    expect(ids({ words: 'nothing like this' })).toEqual([]);
  });
  it('filters by one thing or by several', () => {
    expect(ids({ world: 'farm' })).toEqual(['field', 'barn']);
    expect(ids({ world: NO_WORLD })).toEqual(['attic']);
    expect(ids({ status: 'draft' })).toEqual(['attic']);
    expect(ids({ lang: 'ar' })).toEqual(['barn']);
    expect(ids({ age: '7' })).toEqual(['field', 'attic']);
    expect(ids({ age: '7', world: 'farm' })).toEqual(['field']);
    expect(ids({ engine: 'puzzle' })).toEqual([]);
  });
  it('knows what waits for the next release', () => {
    expect(ids({ status: 'waiting' }, { releasedAt: '2030-01-01' })).toEqual([]);
    expect(ids({ status: 'waiting' })).toEqual(['field', 'barn', 'waves']);
  });
  it('finds what needs attention', () => {
    expect(ids({ need: 'problems' })).toEqual(['barn']);
    expect(ids({ need: 'home' })).toEqual(['field']);
    expect(ids({ need: 'home' }, { brought: new Set(['field']) })).toEqual([]);
    expect(ids({ need: 'new' })).toEqual(['waves']);
  });
  it('sorts by name and by date', () => {
    expect(ids({ order: 'name' })).toEqual(['attic', 'barn', 'field', 'waves']);
    expect(ids({ order: 'newest' })[0]).toBe('barn');
  });
  it('knows when something is searched', () => {
    expect(isFiltered(EVERYTHING)).toBe(false);
    expect(isFiltered({ ...EVERYTHING, order: 'name', words: '  ' })).toBe(false);
    expect(isFiltered({ ...EVERYTHING, age: '4' })).toBe(true);
  });
});

describe('who brings a game along', () => {
  const pack = (id: string, data: object, status = 'published') => ({ id, status, inCore: true, data: { activityIds: [], sequenceIds: [], missionIds: [], ...data } }) as unknown as AdminItem<'pack'>;
  const lesson = (id: string, activityId: string, more: object = {}) => ({ id, status: 'published', inCore: false, data: { steps: [{ activityId }] }, ...more }) as unknown as AdminItem<'sequence'>;
  const story = (id: string, activityId: string, more: object = {}) =>
    ({ id, status: 'published', inCore: false, data: { scenes: [{ type: 'dialogue' }, { type: 'activity', activityId }] }, ...more }) as unknown as AdminItem<'mission'>;

  it('is a pack that is ready, by itself or through its lessons and stories', () => {
    const brought = broughtAlong([pack('p', { activityIds: ['a'], sequenceIds: ['l'], missionIds: ['s'] }), pack('draft', { activityIds: ['x'] }, 'draft')], { lessons: [lesson('l', 'b'), lesson('alone', 'y')], stories: [story('s', 'c')] });
    expect([...brought].toSorted()).toEqual(['a', 'b', 'c']);
  });
  it('is a lesson or a story for everybody, once it is ready', () => {
    const brought = broughtAlong([], { lessons: [lesson('l', 'a', { inCore: true }), lesson('later', 'x', { inCore: true, status: 'draft' })], stories: [story('s', 'b', { inCore: true })] });
    expect([...brought].toSorted()).toEqual(['a', 'b']);
  });
  it('matters only for games that are ready and not for everybody', () => {
    const [field, barn, , attic] = ['field', 'barn', 'waves', 'attic'].map((id) => workspace.item('activity', id)!);
    expect([field, barn, attic].map((item) => hasNoHome(item, new Set()))).toEqual([true, false, false]);
    expect(hasNoHome(field, new Set(['field']))).toBe(false);
  });
});
