import { createRng, EMPTY_CATALOG, zResource, type Difficulty, type PlanContext, type Resource } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { COUNTRIES, REGIONS, WONDERS } from './countries.ts';
import { GUESTS, homesOf } from './homes.ts';
import { GOVERNORATES, map, type AnimalRound, type LandRound, type WonderRound } from './logic.ts';
import { CAPITALS, CONTINENT_NAMES, COUNTRY_NAMES, GOVERNORATE_NAMES, GUEST_NAMES, WONDER_NAMES, WONDER_TALES } from './names.ts';
import { outlineOf } from './maps.ts';
import { isRoomy, OCEANS } from './plan.ts';
import { sheetsFor } from './paper.ts';
import { PLACES } from './places.ts';

const time = '2026-01-01T00:00:00.000Z';
const animal = (id: string, habitat: string | undefined, tags: string[] = []): Resource =>
  zResource.parse({ id, version: 1, kind: 'animal', name: { en: id }, category: 'animals', attributes: habitat ? { habitat } : {}, tags, image: { hash: Buffer.from(id).toString('hex').padEnd(64, '0'), mime: 'image/svg+xml', bytes: 10 }, createdAt: time, updatedAt: time });
const ANIMALS = [animal('lion', 'savanna', ['Africa']), animal('zebra', 'savanna', ['Africa']), animal('tiger', 'jungle', ['Asia']), animal('camel', 'desert'), animal('whale', 'sea'), animal('penguin', 'polar', ['Antarctica']), animal('fox', 'forest'), animal('cow', 'farm')];
const byId = new Map(ANIMALS.map((resource) => [resource.id, resource]));
const context = (difficulty: Difficulty, seed: number): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => byId.get(id),
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const plan = <R>(preset: Record<string, unknown>, difficulty: Difficulty, seed: number, resources = ANIMALS) => map.plan(map.createConfig({ resources, catalog: EMPTY_CATALOG, preset }), context(difficulty, seed)) as R[];

describe('maps', () => {
  it('have every place that is asked for, once, with a name in three languages', () => {
    for (const region of REGIONS) {
      const ids = COUNTRIES[region].flat();
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) {
        expect(outlineOf(region).land(id)?.path, `${region} ${id}`).toMatch(/^M.*Z$/);
        expect(PLACES[region].lands[id]).toBeDefined();
        expect(COUNTRY_NAMES[id as keyof typeof COUNTRY_NAMES], id).toBeDefined();
      }
    }
    for (const id of GOVERNORATES) for (const table of [GOVERNORATE_NAMES, CAPITALS, PLACES.lebanon.lands]) expect(table).toHaveProperty(id);
    for (const id of [...Object.keys(PLACES.continents.lands), ...Object.keys(OCEANS)]) expect(CONTINENT_NAMES).toHaveProperty(id);
    for (const [id, country] of Object.entries(WONDERS)) for (const table of [WONDER_NAMES, WONDER_TALES]) expect([table, PLACES.world.lands]).toEqual([expect.objectContaining({ [id]: expect.anything() }), expect.objectContaining({ [country]: expect.anything() })]);
    expect(Object.keys(GUEST_NAMES)).toEqual(Object.keys(GUESTS));
  });
  it('give neighbours different colours', () => {
    const { lands } = outlineOf('europe');
    expect(new Set(['fr', 'de', 'be', 'ch', 'it', 'es'].map((id) => lands.find((land) => land.id === id)!.tint)).size).toBeGreaterThan(2);
    expect(outlineOf('lebanon').land('beqaa').tint).not.toBe(outlineOf('lebanon').land('baalbek-hermel').tint);
  });
  it('never say anything about places whose borders or names are disputed', () => {
    for (const id of ['il', 'ps', 'eh', 'tw', 'xk']) expect(REGIONS.flatMap((region) => [...COUNTRIES[region].flat(), ...Object.keys(PLACES[region].lands)])).not.toContain(id);
  });
});

describe('rounds with lands', () => {
  const games = [{ topic: 'continents' }, { topic: 'lebanon' }, ...REGIONS.map((region) => ({ topic: 'countries', region }))];
  it.each(games)('have room for every finger, and nobody comes twice: %o', (preset) => {
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        const rounds = plan<LandRound>(preset, level, seed);
        expect(rounds).toHaveLength([4, 5, 6][level - 1]);
        for (const { ids, map: where } of rounds) {
          expect(ids.length, `level ${level}, seed ${seed}`).toBeGreaterThanOrEqual(2);
          expect(ids.length).toBeLessThanOrEqual(8);
          expect(new Set(ids).size).toBe(ids.length);
          expect(isRoomy(where, ids)).toBe(true);
        }
        expect(rounds.at(-1)!.kind).toBe('put');
      }
    }
  });
  it('begin with Lebanon wherever it is on the map', () => {
    for (const region of REGIONS.filter((one) => COUNTRIES[one].flat().includes('lb'))) for (const level of LEVELS) for (const seed of SEEDS) expect(plan<LandRound>({ topic: 'countries', region }, level, seed)[0].ids).toContain('lb');
  });
  it('end with the whole of Lebanon at the first two levels', () => {
    for (const level of [1, 2] as const) for (const seed of SEEDS) expect(plan<LandRound>({ topic: 'lebanon' }, level, seed).at(-1)!.ids.length).toBeGreaterThanOrEqual(5 + level);
  });
  it('are nearly as big as they should be', () => {
    for (const preset of games) for (const level of LEVELS) {
      const sizes = SEEDS.flatMap((seed) => plan<LandRound>(preset, level, seed).map(({ ids }) => ids.length));
      expect(sizes.reduce((a, b) => a + b) / sizes.length, `${JSON.stringify(preset)} ${level}`).toBeGreaterThan([3, 3.6, 4][level - 1]);
    }
  });
});

describe('animals', () => {
  it('always find a home that is on the map, and every place gets somebody', () => {
    for (const level of LEVELS) for (const seed of SEEDS) for (const { places, things } of plan<AnimalRound>({ topic: 'animals' }, level, seed)) {
      expect(places.length).toBeGreaterThanOrEqual(2);
      for (const { homes } of things) expect(homes.length > 0 && homes.every((home) => places.includes(home))).toBe(true);
      for (const place of places) expect(things.some(({ homes }) => homes.includes(place))).toBe(true);
      expect(new Set(things.map(({ id }) => id)).size).toBe(things.length);
      expect(things.map(({ id }) => id)).not.toContain('cow');
      // Three find room at one place. Some animals have two homes, and whoever is put there first must not take the room of another one.
      for (const place of places) expect(things.filter(({ homes }) => homes.includes(place)).length).toBeLessThanOrEqual(3);
    }
  });
  it('have every home on the sheet, also one that was missing in their own round', () => {
    const homes = (id: string) => (id.startsWith('guest:') ? GUESTS[id.slice(6)].continent : homesOf(byId.get(id)!, 'continent'));
    for (const seed of SEEDS) for (const sheet of sheetsFor(plan<AnimalRound>({ topic: 'animals' }, 3, seed), homes)) {
      if (sheet.kind !== 'animals') continue;
      for (const { id, homes: right } of sheet.things) expect([...right].sort(), id).toEqual(homes(id).filter((home) => sheet.places.includes(home)).sort());
    }
  });
  it('know that penguins live in the south and polar bears in the north', () => {
    const homes = SEEDS.flatMap((seed) => plan<AnimalRound>({ topic: 'animals' }, 2, seed).flatMap(({ things }) => things));
    for (const { id, homes: right } of homes) {
      if (id === 'penguin') expect(right).toEqual(['antarctica']);
      if (id === 'guest:polar-bear') expect(right).toEqual(['arctic']);
    }
  });
});

it('famous places stand far enough apart for their names', () => {
  for (const level of LEVELS) for (const seed of SEEDS) {
    const rounds = plan<WonderRound>({ topic: 'buildings' }, level, seed);
    expect(rounds[0].ids).toContain('baalbek');
    for (const { ids } of rounds) {
      expect(ids.length).toBeGreaterThanOrEqual(3);
      expect(new Set(ids.map((id) => WONDERS[id])).size).toBe(ids.length);
    }
  }
});

describe('whatever a teacher sets', () => {
  const TOPICS = ['continents', 'countries', 'lebanon', 'animals', 'buildings'];
  it('makes as many rounds as wanted, and none is empty or asks twice for the same', () => {
    for (const topic of TOPICS) for (const region of topic === 'countries' ? REGIONS : ['world'])
      for (const parts of [2, 6]) for (const reach of [1, 3]) for (const rounds of [1, 20]) for (const shuffle of [true, false]) for (const task of ['put', 'find', 'both']) {
        const config = map.createConfig({ resources: ANIMALS, catalog: EMPTY_CATALOG, preset: { topic, region, task } });
        const levels = Object.fromEntries(LEVELS.map((level) => [level, { ...config.levels[level], parts, reach, rounds }]));
        for (const difficulty of LEVELS) {
          const ctx = context(difficulty, 7);
          const made = map.plan({ ...config, levels } as typeof config, { ...ctx, rules: { ...ctx.rules, shuffle } });
          const what = `${topic} ${region} ${parts} ${reach} ${rounds} ${shuffle} ${task} ${difficulty}`;
          expect(made.length, what).toBe(rounds);
          for (const round of made) {
            const ids = 'ids' in round ? round.ids : round.things.map(({ id }) => id);
            expect(ids.length, what).toBeGreaterThan(1);
            expect(new Set(ids).size, what).toBe(ids.length);
          }
        }
      }
  });
});
