import { createRng, EMPTY_CATALOG, zResource, type Difficulty, type Lang, type PlanContext, type Resource } from '@zero1/core';
import { CATALOG } from '@zero1/content';
import { unvowelledWords } from '@zero1/i18n/vowels.ts';
import { describe, expect, it } from 'vitest';
import { memory, MEMORY_PAIRINGS, type MemoryConfig } from './logic.ts';
import { PAPER, S } from './strings.ts';

const time = '2026-01-01T00:00:00.000Z';
const thing = (id: string, en: string, fr = en, ar = en): Resource =>
  zResource.parse({
    id, version: 1, kind: 'object', name: { en, fr, ar }, category: 'things',
    image: { hash: Buffer.from(id).toString('hex').padEnd(64, '0'), mime: 'image/svg+xml', bytes: 10 }, createdAt: time, updatedAt: time,
  });
const context = (resources: Resource[], lang: Lang = 'en', difficulty: Difficulty = 1, seed = 1): PlanContext => ({
  lang, numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => resources.find((one) => one.id === id),
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const make = (resources: Resource[], pairing: MemoryConfig['pairing']) => memory.createConfig({ resources, catalog: EMPTY_CATALOG, preset: { pairing } });
const namesAreTheSame = [thing('orange', 'orange'), thing('paint', 'Orange'), thing('ball', 'ball')];

describe('memory: what a teacher is told', () => {
  it('is only called ready when there are two pairs', () => {
    for (const pairing of MEMORY_PAIRINGS) {
      for (const resources of [namesAreTheSame, namesAreTheSame.slice(0, 2)]) {
        const [config, ctx] = [make(resources, pairing), context(resources)];
        const errors = memory.validate(config, ctx).filter(({ level }) => level === 'error');
        expect(errors.length === 0, `${pairing}, ${resources.length} pictures`).toBe(memory.plan(config, ctx).length > 0);
      }
    }
  });
  it('counts the pairs that there will really be', () => {
    const messages = (pairing: MemoryConfig['pairing']) => memory.validate(make(namesAreTheSame, pairing), context(namesAreTheSame)).map(({ message }) => message.en!);
    expect(messages('same')).toEqual([]);
    expect(messages('word').some((message) => /\b2 pairs instead of 3\b/.test(message))).toBe(true);
  });
  it('makes activities from templates that ask the same thing', () => {
    const { ideas } = memory.suggest({ resources: namesAreTheSame, catalog: CATALOG, lang: 'en' });
    for (const idea of ideas) expect(CATALOG.templates.find(({ id }) => id === idea.templateId)?.preset, idea.id).toMatchObject({ pairing: idea.config.pairing });
  });
});

it('memory: a word on the table never fits two pictures', () => {
  const street = [thing('car', 'car', 'voiture', 'سَيَّارَة'), thing('ambulance', 'ambulance', 'ambulance', 'سَيَّارَةُ إِسْعَاف'), thing('bus', 'bus', 'bus', 'حَافِلَة'), thing('boat', 'boat', 'bateau', 'قَارِب')];
  const roundsOf = (pairing: MemoryConfig['pairing'], seed: number) =>
    memory.plan(make(street, pairing), context(street, 'ar', 1, seed)).map(({ cards }) => cards.map(({ resourceId }) => resourceId)).filter((ids) => ids.includes('car') && ids.includes('ambulance'));
  const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
  expect(seeds.flatMap((seed) => roundsOf('word', seed))).toEqual([]);
  // Without words nobody is misled.
  expect(seeds.flatMap((seed) => roundsOf('same', seed)).length).toBeGreaterThan(0);
});

describe('memory: words for children', () => {
  const texts = [...MEMORY_PAIRINGS.map((pairing) => memory.instructions(make([], pairing))), ...Object.values(PAPER), ...Object.values(S)];
  it('carry all vowel marks', () => {
    expect(texts.flatMap(({ ar }) => unvowelledWords(ar!))).toEqual([]);
  });
  it('speak to one child, like a school book', () => {
    expect(texts.map(({ ar }) => ar!).filter((text) => /(^|\s)لِن/.test(text))).toEqual([]);
  });
});
