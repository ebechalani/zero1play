import { zCatalog, zResource, type Resource, type ResourceNote } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { EVERYTHING, findResources, inSeason, shelvesOf, takeStock, type Notes, type Search } from './find.ts';

const now = '2026-01-01T00:00:00.000Z';
const thing = (id: string, en: string, fr: string, ar: string, more: Partial<Resource> = {}) =>
  zResource.parse({ id, version: 1, kind: 'object', category: 'fruits', name: { en, fr, ar }, createdAt: now, updatedAt: now, ...more });

const all = [
  thing('bus', 'Bus', 'Bus', 'حَافِلَةٌ', { category: 'transport', ageRange: [5, 8] }),
  thing('apple', 'Apple', 'Pomme', 'تُفَّاحَةٌ', { attributes: { color: 'red' } }),
  thing('pineapple', 'Pineapple', 'Ananas', 'أَنَانَاسٌ', { attributes: { color: 'yellow' } }),
  thing('strawberry', 'Strawberry', 'Fraise', 'فَرَاوْلَةٌ', { attributes: { color: 'red' }, tags: ['summer'] }),
  thing('cow', 'Cow', 'Vache', 'بَقَرَةٌ', { kind: 'animal', category: 'animals', subcategory: 'farm' }),
  thing('lion', 'Lion', '', '', { kind: 'animal', category: 'animals', subcategory: 'wild' }),
  thing('secret', 'Secret', 'Secret', 'سِرٌّ', { status: 'hidden' }),
  thing('odd', 'Odd', 'Bizarre', 'غَرِيبٌ', { category: 'uploads' }),
];
const catalog = zCatalog.parse({
  categories: [
    { id: 'fruits', name: { en: 'Fruit', fr: 'Fruits', ar: 'فَوَاكِه' }, order: 1, coverId: 'strawberry' },
    { id: 'animals', name: { en: 'Animals', fr: 'Animaux', ar: 'حَيَوَانَات' }, order: 2, subcategories: [{ id: 'farm', name: { en: 'Farm animals', fr: 'Animaux de la ferme' } }] },
    { id: 'transport', name: { en: 'Vehicles' }, order: 3 },
    { id: 'empty', name: { en: 'Empty' }, order: 4 },
  ],
  attributes: [{ id: 'color', name: { en: 'Colour' }, question: { en: 'Which colour?' }, values: [{ id: 'red', name: { en: 'Red', fr: 'Rouge', ar: 'أَحْمَر' } }] }],
  collections: [
    { id: 'breakfast', name: { en: 'Breakfast' }, resourceIds: ['strawberry', 'gone', 'apple'] },
    { id: 'winter', name: { en: 'Winter' }, resourceIds: ['cow'], season: { from: '11-15', to: '01-15' } },
    { id: 'nothing', name: { en: 'Nothing' }, resourceIds: ['gone'] },
  ],
});
const stock = takeStock(all, catalog, null);
const note = (id: string, more: Partial<ResourceNote>): [string, ResourceNote] => [id, { id, attributes: {}, favorite: false, usedAt: null, ...more }];
const notes: Notes = {
  notes: new Map([
    note('cow', { favorite: true, usedAt: '2026-02-01T00:00:00.000Z' }),
    note('bus', { usedAt: '2026-03-01T00:00:00.000Z' }),
    note('apple', { favorite: false }),
  ]),
  collections: [{ id: 'mine', name: 'Monday', color: '#14B8A6', resourceIds: ['lion', 'bus', 'gone'], updatedAt: now }],
};
const find = (search: Partial<Search>) => findResources({ ...EVERYTHING, ...search }, stock, notes, catalog).map(({ id }) => id);

describe('finding pictures', () => {
  it('shows what is published, category by category', () => {
    expect(find({})).toEqual(['apple', 'pineapple', 'strawberry', 'cow', 'lion', 'bus', 'odd']);
    expect(takeStock(all, catalog, ['animal']).resources.map(({ id }) => id)).toEqual(['cow', 'lion']);
  });

  it('puts the best matches first, in every language', () => {
    expect(find({ words: 'apple' })).toEqual(['apple', 'pineapple']);
    expect(find({ words: 'POMME' })).toEqual(['apple']);
    // Without vowel marks, the way people type.
    expect(find({ words: 'تفاحة' })).toEqual(['apple']);
    expect(find({ words: 'nothing like it' })).toEqual([]);
  });

  it('also finds by group, fact and tag', () => {
    expect(find({ words: 'ferme' })).toEqual(['cow']);
    expect(find({ words: 'rouge' })).toEqual(['apple', 'strawberry']);
    expect(find({ words: 'fruit rouge' })).toEqual(['apple', 'strawberry']);
    expect(find({ words: 'summer' })).toEqual(['strawberry']);
  });

  it('knows the shelves', () => {
    expect(find({ shelf: 'favorites' })).toEqual(['cow']);
    expect(find({ shelf: 'recent' })).toEqual(['bus', 'cow']);
    expect(find({ shelf: 'category:animals' })).toEqual(['cow', 'lion']);
    // Sets keep their own order and leave out what is no longer there.
    expect(find({ shelf: 'set:breakfast' })).toEqual(['strawberry', 'apple']);
    expect(find({ shelf: 'own:mine' })).toEqual(['lion', 'bus']);
    expect(find({ shelf: 'own:unknown' })).toEqual([]);
  });

  it('filters by group, age, fact and language', () => {
    expect(find({ shelf: 'category:animals', group: 'farm' })).toEqual(['cow']);
    expect(find({ age: 3 })).not.toContain('bus');
    expect(find({ age: 5 })).toContain('bus');
    expect(find({ fact: 'color:red' })).toEqual(['apple', 'strawberry']);
    expect(find({ shelf: 'category:animals', named: 'fr' })).toEqual(['cow']);
  });
});

describe('shelves', () => {
  const shelves = (today: string) => shelvesOf(stock, notes, catalog, today);

  it('lists what is not empty, with a cover and a count', () => {
    const { categories, own } = shelves('07-01');
    expect(categories.map(({ id, count, cover }) => [id, count, cover?.id])).toEqual([
      ['category:fruits', 3, 'strawberry'],
      ['category:animals', 2, 'cow'],
      ['category:transport', 1, 'bus'],
      ['category:uploads', 1, 'odd'],
    ]);
    expect(own.map(({ id, count }) => [id, count])).toEqual([['own:mine', 2]]);
  });

  it('shows seasonal sets only in their season, and first', () => {
    expect(shelves('07-01').sets.map(({ id }) => id)).toEqual(['set:breakfast']);
    expect(shelves('12-24').sets.map(({ id }) => id)).toEqual(['set:winter', 'set:breakfast']);
  });

  it('understands seasons that go over New Year', () => {
    const winter = { from: '11-15', to: '01-15' };
    expect(['11-14', '11-15', '12-31', '01-01', '01-15', '01-16'].map((day) => inSeason(winter, day))).toEqual([false, true, true, true, true, false]);
    expect(['02-28', '03-01', '04-30', '05-01'].map((day) => inSeason({ from: '03-01', to: '04-30' }, day))).toEqual([false, true, true, false]);
  });
});
