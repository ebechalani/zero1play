import { createRng, EMPTY_CATALOG, zResource, type FileRef, type Lang, type PlanContext, type Resource } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { listenSelect } from './logic.ts';

const time = '2026-01-01T00:00:00.000Z';
const file = (id: string, mime: FileRef['mime']): FileRef => ({ hash: Buffer.from(id).toString('hex').padEnd(64, '0').slice(0, 64), mime, bytes: 10 });
const thing = (id: string, [en, fr, ar]: [string, string, string], sound: string | null = id): Resource =>
  zResource.parse({
    id, version: 1, kind: 'object', name: { en, fr, ar }, category: 'vehicles', image: file(`picture ${id}`, 'image/svg+xml'), sounds: sound ? [file(`sound ${sound}`, 'audio/wav')] : [],
    createdAt: time, updatedAt: time,
  });
const ROAD = [
  thing('car', ['car', 'voiture', 'سَيَّارَة']),
  thing('ambulance', ['ambulance', 'ambulance', 'سَيَّارَةُ إِسْعَاف']),
  thing('truck', ['truck', 'camion', 'شَاحِنَة']),
  thing('fire-truck', ['fire truck', 'camion de pompiers', 'سَيَّارَةُ إِطْفَاء']),
  thing('bus', ['bus', 'bus', 'حَافِلَة']),
  thing('train', ['train', 'train', 'قِطَار']),
];
const context = (things: Resource[], lang: Lang, seed: number, difficulty: PlanContext['difficulty'] = 3): PlanContext => ({
  lang, numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => things.find((one) => one.id === id),
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const make = (things: Resource[], prompt: 'name' | 'sound' = 'name') => listenSelect.createConfig({ resources: things, catalog: EMPTY_CATALOG, preset: { prompt } });
/** The rounds of many games. */
const rounds = (things: Resource[], lang: Lang, prompt?: 'name' | 'sound') =>
  Array.from({ length: 40 }, (_, seed) => listenSelect.plan(make(things, prompt), context(things, lang, seed + 1))).flat();
const together = (things: Resource[], lang: Lang, one: string, other: string, prompt?: 'name' | 'sound') =>
  rounds(things, lang, prompt).filter(({ targetId, choiceIds }) => (targetId === one && choiceIds.includes(other)) || (targetId === other && choiceIds.includes(one))).length;

describe('listen and choose: only one picture is right', () => {
  // A fire truck is a truck, too, and in Arabic an ambulance is called "car of help".
  it.each([
    ['en', 'truck', 'fire-truck', 'ar'],
    ['fr', 'truck', 'fire-truck', 'ar'],
    ['ar', 'car', 'ambulance', 'en'],
    ['ar', 'car', 'fire-truck', 'fr'],
  ] as const)('%s: no round has "%s" and "%s", which are a good question in "%s"', (lang, one, other, elsewhere) => {
    expect(together(ROAD, lang, one, other)).toBe(0);
    expect(together(ROAD, elsewhere, one, other)).toBeGreaterThan(0);
  });
  it('nor two things that sound the same', () => {
    const cars = [ROAD[0], thing('taxi', ['taxi', 'taxi', 'تَاكْسِي'], 'car'), ROAD[4], ROAD[5]];
    expect(together(cars, 'en', 'car', 'taxi', 'sound')).toBe(0);
    expect(together(cars, 'en', 'car', 'taxi')).toBeGreaterThan(0);
  });
  it('but nothing else to choose from is no reason to have no game', () => {
    const pair = [ROAD[2], ROAD[3]];
    for (const { choiceIds } of rounds(pair, 'en')) expect(choiceIds).toHaveLength(2);
    expect(rounds(pair, 'en').length).toBeGreaterThan(0);
  });
});

it('listen and choose: tells a teacher which pictures are left out, because they make no sound', () => {
  const things = [...ROAD.slice(0, 3), thing('cloud', ['cloud', 'nuage', 'سَحَابَة'], null)];
  const issues = listenSelect.validate(make(things, 'sound'), context(things, 'en', 1));
  expect(issues.map(({ level, slotId, resourceId }) => ({ level, slotId, resourceId }))).toEqual([{ level: 'warning', slotId: 'items', resourceId: 'cloud' }]);
  expect(Object.values(issues[0].message)).toEqual([expect.stringContaining('cloud'), expect.stringContaining('nuage'), expect.stringContaining('سَحَابَة')]);
  expect(listenSelect.validate(make(things), context(things, 'en', 1))).toEqual([]);
});
