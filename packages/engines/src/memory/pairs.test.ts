import { createRng, zResource, type Lang, type Resource } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { dealPairs, shareAName } from './pairs.ts';

const time = '2026-01-01T00:00:00.000Z';
const thing = (id: string, name: Partial<Record<Lang, string>> = { en: id }, kind = 'object') =>
  zResource.parse({ id, version: 1, kind, name, category: 'things', createdAt: time, updatedAt: time });
const idsOf = (round: readonly Resource[]) => round.map(({ id }) => id);

describe('names that are right for two things', () => {
  const both = (lang: Lang, one: string, other: string, kind?: string) => shareAName(thing('a', { [lang]: one }, kind), thing('b', { [lang]: other }, kind), lang);
  it('say what a thing is at their end in English, and at their beginning in French and Arabic', () => {
    expect(both('en', 'truck', 'fire truck')).toBe(true);
    expect(both('en', 'Robot arm', 'robot')).toBe(false);
    expect(both('fr', 'camion', 'camion de pompiers')).toBe(true);
    expect(both('fr', 'casque de vélo', 'vélo')).toBe(false);
    expect(both('ar', 'سَيَّارَة', 'سَيَّارَةُ إِسْعَاف')).toBe(true);
    expect(both('ar', 'وِعَاءُ حَلِيب', 'حَلِيب')).toBe(false);
  });
  it('are whole words, and never those of numbers', () => {
    expect(both('en', 'ant', 'elephant')).toBe(false);
    expect(both('ar', 'سِتَّة', 'سِتَّةَ عَشَر', 'number')).toBe(false);
  });
  it('need to be there', () => expect(both('en', '', 'truck')).toBe(false));
});

describe('dealing pairs', () => {
  const pictures = ['a', 'b', 'c', 'd', 'e'].map((id) => thing(id));
  const deal = (pairs: number, rounds: number, more = {}, seed = 1, from = pictures) => dealPairs(createRng(seed), from, { pairs, rounds, shuffle: true, ...more }).map(idsOf);

  it('shows every picture once before any comes back, and none twice in a round', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const rounds = deal(3, 4, {}, seed);
      expect(new Set(rounds.slice(0, 2).flat()).size).toBe(5);
      for (const round of rounds) expect(new Set(round).size).toBe(3);
    }
  });
  it('keeps the order of the teacher', () => {
    expect(deal(2, 3, { shuffle: false })).toEqual([['a', 'b'], ['c', 'd'], ['e', 'a']]);
  });
  it('keeps two apart that clash, and the one that had to wait comes next', () => {
    const clash = (one: Resource, other: Resource) => ['ab', 'ba'].includes(one.id + other.id);
    for (let seed = 1; seed <= 30; seed++) {
      const rounds = deal(3, 3, { clash }, seed);
      for (const round of rounds) expect(round.includes('a') && round.includes('b')).toBe(false);
      expect(rounds.flat()).toEqual(expect.arrayContaining(['a', 'b']));
    }
  });
  it('makes a game of two pictures in any case', () => {
    expect(deal(3, 1, { clash: () => true, shuffle: false })).toEqual([['a', 'b']]);
  });
});
