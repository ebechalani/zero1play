import { describe, expect, it } from 'vitest';
import { EMPTY_CATALOG, zCategory, zCollection, zResource, zTag, type Resource } from '@zero1/core';
import { coverOf, createFinder, EVERYTHING, gapsOf, isFiltered, NO_CATEGORY, shelfOfKind, usualKind, type Search, type Thing } from './find.ts';

const file = { hash: 'a'.repeat(64), mime: 'image/png' as const, bytes: 1 };
const make = (id: string, more: Partial<Resource> = {}, item: Partial<Thing> = {}): Thing => ({
  kind: 'resource', id, version: 1, status: 'published', inCore: true, updatedAt: '2027-02-01', updatedBy: 'Eddy',
  data: zResource.parse({ id, version: 1, kind: 'object', name: { en: id }, category: 'food', image: file, createdAt: '2027-01-01T00:00', updatedAt: '2027-01-01T00:00', ...more }),
  ...item,
});
const catalog = {
  ...EMPTY_CATALOG,
  categories: [
    zCategory.parse({ id: 'food', name: { en: 'Food', fr: 'Aliments' }, order: 1 }),
    zCategory.parse({ id: 'animals', name: { en: 'Animals', fr: 'Animaux', ar: 'حيوانات' }, order: 0, subcategories: [{ id: 'farm', name: { fr: 'Animaux de la ferme' } }] }),
  ],
  tags: [zTag.parse({ id: 'milk', name: { en: 'milk', fr: 'lait', ar: 'حليب' } })],
  collections: [zCollection.parse({ id: 'red', name: { en: 'Red' }, resourceIds: ['apple'] })],
};
const things = [
  make('pineapple', { createdAt: '2027-01-03T00:00' }),
  make('apple', { name: { en: 'apple', fr: 'pomme', ar: 'تُفَّاحَة' }, attributes: {} }, { status: 'draft', updatedAt: '2027-03-01' }),
  make('cow', { name: { en: 'cow', fr: 'vache' }, kind: 'animal', category: 'animals', subcategory: 'farm', tags: ['milk'] }, { updatedAt: '2027-03-02' }),
  make('fish', { kind: 'animal', category: 'animals', createdAt: '2027-01-02T00:00' }, { status: 'hidden' }),
];
const find = createFinder();
const ids = (search: Partial<Search>, releasedAt?: string) => find(things, { ...EVERYTHING, ...search }, { catalog, lang: 'en', releasedAt }).map(({ id }) => id);

describe('finding things', () => {
  it('searches in every language, in tags and in categories', () => {
    expect(ids({ words: 'pomme' })).toEqual(['apple']);
    expect(ids({ words: 'تفاحة' })).toEqual(['apple']);
    expect(ids({ words: 'lait' })).toEqual(['cow']);
    expect(ids({ words: 'animaux ferme' })).toEqual(['cow']);
    expect(ids({ words: 'nothing like this' })).toEqual([]);
  });
  it('puts the best name first', () => expect(ids({ words: 'apple' })).toEqual(['apple', 'pineapple']));
  it('filters', () => {
    expect(ids({ kind: 'animal', order: 'name' })).toEqual(['cow', 'fish']);
    expect(ids({ category: 'animals/farm' })).toEqual(['cow']);
    expect(ids({ tag: 'حليب' })).toEqual(['cow']);
    expect(ids({ collection: 'red' })).toEqual(['apple']);
    expect(ids({ collection: 'gone' })).toEqual([]);
    expect(ids({ status: 'draft' })).toEqual(['apple']);
    expect(ids({ gap: 'name-fr', order: 'name' })).toEqual(['fish', 'pineapple']);
  });
  it('knows what waits for the next release', () => {
    expect(ids({ status: 'waiting', order: 'name' }, '2027-02-15')).toEqual(['cow']);
    expect(ids({ status: 'waiting', order: 'name' })).toEqual(['cow', 'fish', 'pineapple']);
  });
  it('sorts', () => {
    expect(ids({ order: 'newest' })).toEqual(['pineapple', 'fish', 'apple', 'cow']);
    expect(ids({ order: 'changed' })).toEqual(['cow', 'apple', 'fish', 'pineapple']);
    expect(ids({ order: 'name' })).toEqual(['apple', 'cow', 'fish', 'pineapple']);
    expect(ids({ order: 'category' })).toEqual(['fish', 'cow', 'apple', 'pineapple']);
  });
});

describe('what is missing', () => {
  const categories = new Set(['food', 'animals']);
  it('names, the category, the rights and the file', () => {
    expect(gapsOf(things[1].data, categories)).toEqual(['voice-en', 'voice-fr', 'voice-ar']);
    const bare = make('bare', { name: {}, category: NO_CATEGORY, image: null, rights: { owner: '', license: '', embeddable: true } });
    expect(gapsOf(bare.data, categories).slice(0, 6)).toEqual(['file', 'name-en', 'name-fr', 'name-ar', 'category', 'rights']);
  });
  it('depends on the kind', () => {
    expect(gapsOf(make('beach', { kind: 'background', name: { en: 'a', fr: 'b', ar: 'c' } }).data, categories)).toEqual([]);
    expect(gapsOf(make('bell', { kind: 'sound', image: null, sounds: [file], name: { en: 'a', fr: 'b', ar: 'c' } }).data, categories)).toEqual([]);
    expect(gapsOf(make('film', { kind: 'video' }).data, categories)).toContain('file');
    expect(gapsOf(make('zero', { kind: 'character', image: null, rig: 'zero' }).data, categories)).not.toContain('file');
  });
});

it('knows when something is filtered', () => {
  expect(isFiltered({ ...EVERYTHING, order: 'name', words: ' ' })).toBe(false);
  expect(isFiltered({ ...EVERYTHING, gap: 'rights' })).toBe(true);
});

it('shows the picture of the largest category for a kind', () => {
  const animals = [make('bee', { kind: 'animal', category: 'food' }), ...things.filter(({ data }) => data.kind === 'animal')];
  const withCover = (coverId: string | null) => catalog.categories.map((category) => (category.id === 'animals' ? { ...category, coverId } : category));
  expect(coverOf(animals, withCover('cow')).id).toBe('cow');
  // The cover may be a thing of another kind, or gone. Then it is one that children can see.
  expect(coverOf(animals, withCover('apple')).id).toBe('bee');
  expect(coverOf([make('draft', {}, { status: 'draft' })], []).id).toBe('draft');
});

it('knows what most things of a category are', () => {
  const resources = things.map(({ data }) => data);
  expect(usualKind(resources, 'animals')).toBe('animal');
  expect(usualKind(resources, 'unknown')).toBe('object');
  // One background without a category does not make backgrounds of everything else without one.
  const bare = make('bg-new', { kind: 'background', category: NO_CATEGORY }).data;
  expect(usualKind([...resources, bare], NO_CATEGORY)).toBe('object');
});

it('knows the shelf that belongs to a kind', () => {
  const beach = make('beach', { kind: 'background', category: 'scenes' }).data;
  const lost = make('lost', { kind: 'background', category: NO_CATEGORY }).data;
  const resources = [...things.map(({ data }) => data), beach, lost, { ...lost, id: 'lost-too' }];
  expect(shelfOfKind(resources, 'background')).toBe('scenes');
  expect(shelfOfKind(resources, 'animal')).toBe('animals');
  expect(shelfOfKind(resources, 'character')).toBeNull();
  expect(shelfOfKind(resources, 'object')).toBeNull();
});
