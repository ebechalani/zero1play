import { describe, expect, it } from 'vitest';
import type { Idea } from '../engine.ts';
import { CATALOG, library, RESOURCES } from './fixtures.ts';
import { ideasForRequest, matchResources, themeForRequest, unknownTopicWords } from './match.ts';
import { parseTeacherRequest } from './request.ts';

const ask = (topicWords: string[], more: { age?: [number, number]; range?: [number, number] } = {}, from = library()) =>
  matchResources({ topicWords, age: null, range: null, ...more }, from).map((one) => one.id);
const read = (text: string) => matchResources(parseTeacherRequest(text), library()).map((one) => one.id);

describe('matchResources', () => {
  it('finds by name, group, tag and fact, in every language', () => {
    expect(ask(['vache'])).toEqual(['cow']);
    expect(ask(['cows'])).toEqual(['cow']);
    expect(ask(['بقرة'])).toEqual(['cow']);
    expect(ask(['vegetables'])).toEqual(['carrot']);
    expect(ask(['food'])).toEqual(['apple', 'banana', 'cherry', 'carrot']);
    expect(ask(['yellow'])).toEqual(['banana']);
  });
  it('wants all words to fit when they describe one thing', () => {
    expect(read('games with farm animals').toSorted()).toEqual(['cow', 'hen', 'horse']);
    expect(read('des jeux avec les animaux de la ferme').toSorted()).toEqual(['cow', 'hen', 'horse']);
    expect(read('ألعاب عن حيوانات المزرعة').toSorted()).toEqual(['cow', 'hen', 'horse']);
    expect(read('red fruits').toSorted()).toEqual(['apple', 'cherry']);
  });
  it('brings both groups when they are different things', () => {
    expect(ask(['fruits', 'vegetables']).toSorted()).toEqual(['apple', 'banana', 'carrot', 'cherry']);
  });
  it('puts the best match first', () => {
    expect(ask(['car'])[0]).toBe('car');
    expect(ask(['سيارة'])[0]).toBe('car');
  });
  it('respects ages, and only offers published pictures, not backgrounds', () => {
    expect(ask(['tractor'])).toEqual(['tractor']);
    expect(ask(['tractor'], { age: [3, 5] })).toEqual([]);
    expect(ask(['secret'])).toEqual([]);
    expect(ask(['farm'])).not.toContain('farm-scene');
    expect(ask(['space'])).toEqual(['rocket', 'planet']);
  });
  it('limits number cards to the numbers that were asked for', () => {
    expect(ask(['numbers']).toSorted()).toEqual(['number-1', 'number-12', 'number-2', 'number-3']);
    expect(ask(['numbers'], { range: [2, 10] })).toEqual(['number-2', 'number-3']);
    expect(ask(['animals'], { range: [2, 10] })).toContain('cow');
  });
  it('copes with an empty library, an empty catalogue, and nothing to look for', () => {
    expect(ask(['cow'], {}, library([]))).toEqual([]);
    const bare = library(RESOURCES, { ...CATALOG, categories: [], attributes: [], themes: [], templates: [] });
    expect(ask(['cow'], {}, bare)).toEqual(['cow']);
    // The ids in the resources still say something when nobody described them.
    expect(ask(['animals'], {}, bare)).toContain('tiger');
    expect(ask(['jungle'], {}, bare)).toEqual(['tiger']);
    expect(ask(['wild'], {}, bare).toSorted()).toEqual(['fish', 'tiger']);
    expect(ask([])).toEqual([]);
    expect(ask(['constructor', '__proto__'])).toEqual([]);
  });
});

describe('unknownTopicWords', () => {
  it('names what the library has no picture for', () => {
    expect(unknownTopicWords({ topicWords: ['dinosaurs', 'cows'], age: null, range: null }, library())).toEqual(['dinosaurs']);
    expect(unknownTopicWords({ topicWords: [], age: null, range: null }, library())).toEqual([]);
  });
});

describe('themeForRequest', () => {
  const theme = (text: string, catalog = CATALOG) => themeForRequest(parseTeacherRequest(text), catalog)?.id ?? null;
  it('finds the theme in three languages', () => {
    expect(theme('a game about fruits with a space theme')).toBe('space');
    expect(theme('un jeu sur le thème de la ferme')).toBe('farm');
    expect(theme('لعبة عن الفواكه في الفضاء')).toBe('space');
  });
  it('has no answer when none was asked for, or the catalogue has none', () => {
    expect(theme('a game about fruits')).toBeNull();
    expect(theme('a game with a space theme', { ...CATALOG, themes: [] })).toBeNull();
    expect(theme('a game with a space theme', { ...CATALOG, themes: CATALOG.themes.map((one) => ({ ...one, enabled: false })) })).toBeNull();
  });
});

describe('ideasForRequest', () => {
  const ideas = (['sorting', 'memory', 'counting', 'memory', 'pattern'] as const).map(
    (engineId, index): Idea => ({ id: `${engineId}-${index}`, engineId, templateId: 't', title: {}, reason: {}, config: {}, score: 1 - index / 10 }),
  );
  const chosen = (count: number | null, ...engineHints: Idea['engineId'][]) => ideasForRequest(ideas, { count, engineHints }).map((idea) => idea.id);
  it('takes the games that were named first, then the best others', () => {
    expect(chosen(3, 'memory')).toEqual(['memory-1', 'memory-3', 'sorting-0']);
    expect(chosen(null)).toEqual(['sorting-0', 'memory-1', 'counting-2']);
    expect(chosen(50)).toHaveLength(5);
  });
});
