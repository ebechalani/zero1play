// What every word list has to keep to. `npx vitest run packages/content/src/resources -t "fruits"` checks one group.
import { describe, expect, it } from 'vitest';
import { LANGS, type FileRef, type Lang } from '@zero1/core';
import { unvowelledWords } from '@zero1/i18n/vowels.ts';
import { ATTRIBUTE_VALUES, CORE_IDS, PACK_IDS } from '../ids.ts';
import { toResource, type ResourceSeed } from './define.ts';

const modules = import.meta.glob<{ default: ResourceSeed[] }>('./*.ts');
const load = async (group: string) => {
  const file = modules[`./${group}.ts`];
  if (!file) throw new Error(`resources/${group}.ts does not exist yet`);
  return (await file()).default;
};

/** Things nobody counts. Everything else needs its plural in all three languages. */
const NOT_COUNTED = new Set(['rain', 'milk', 'honey', 'wifi', 'toothpaste', 'tabbouleh', 'wheat', 'sun', 'earth', 'eiffel-tower', 'pigeon-rocks', 'baalbek-temple']);
const GROUPS_WITHOUT_PLURAL = ['numbers', 'letters', 'flags', 'backgrounds', 'characters', 'feelings'];
const GROUPS_WITH_FACTS = ['animals-farm', 'animals-small', 'animals-wild', 'animals-sea', 'nature', 'science', 'places', 'vehicles', ...Object.keys(PACK_IDS)];

const groups: [string, readonly string[]][] = [...Object.entries(CORE_IDS), ...Object.entries(PACK_IDS)];
const anyFile: ReadonlyMap<string, FileRef> = Object.assign(new Map<string, FileRef>(), {
  get: () => ({ hash: 'a'.repeat(64), mime: 'image/svg+xml', bytes: 1 }) satisfies FileRef,
});

describe.each(groups)('%s', (group, ids) => {
  it('describes every picture once', async () => {
    expect((await load(group)).map((seed) => seed.id).sort()).toEqual([...ids].sort());
  });

  it('becomes valid resources', async () => {
    for (const seed of await load(group)) expect(() => toResource(seed, anyFile, '2026-01-01T00:00:00.000Z'), seed.id).not.toThrow();
  });

  it('has names in three languages, plurals for everything that is counted, and facts where children expect them', async () => {
    const missing: string[] = [];
    for (const seed of await load(group)) {
      for (const lang of LANGS) {
        if (!seed.name[lang]) missing.push(`${seed.id}: name in ${lang}`);
        if (seed.fact && !seed.fact[lang]) missing.push(`${seed.id}: fact in ${lang}`);
        if (seed.alt && !seed.alt[lang]) missing.push(`${seed.id}: alt in ${lang}`);
      }
      if (!seed.plural && !NOT_COUNTED.has(seed.id) && !GROUPS_WITHOUT_PLURAL.includes(group)) missing.push(`${seed.id}: plural`);
      if (!seed.fact && GROUPS_WITH_FACTS.includes(group)) missing.push(`${seed.id}: fact`);
    }
    expect(missing).toEqual([]);
  });

  it('writes Arabic with all its vowel marks', async () => {
    const gaps = (await load(group)).flatMap((seed) =>
      [seed.name.ar, seed.plural?.ar, seed.alt?.ar, seed.fact?.ar].flatMap((words) => unvowelledWords(words ?? '')).map((word) => `${seed.id}: ${word}`),
    );
    expect(gaps).toEqual([]);
  });

  it('only states facts that the catalogue knows', async () => {
    const wrong = (await load(group)).flatMap((seed) =>
      Object.entries(seed.attributes).filter(([key, value]) => !(ATTRIBUTE_VALUES as Record<string, readonly string[]>)[key]?.includes(value)).map(([key, value]) => `${seed.id}: ${key}=${value}`),
    );
    expect(wrong).toEqual([]);
  });
});

describe('all groups together', () => {
  /** Pairs of pictures that may share a name, because a game never shows both. */
  const SAME_NAME_IS_FINE = new Set<string>([
    // One word has two meanings here: the robots are named after their digits, the colour after the fruit,
    // and the shape after the star in the sky. The engines keep pictures with the same name apart (uniqueByName).
    'number-0 zero',
    'number-1 one',
    'orange paint-orange',
    'shape-star star',
  ]);

  it('never gives two pictures the same name, because a child who hears it could not tell them apart', async () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const [group] of groups) {
      if (group === 'backgrounds') continue;
      for (const seed of await load(group)) {
        for (const lang of LANGS as readonly Lang[]) {
          const key = `${lang}:${seed.name[lang]?.toLowerCase()}`;
          const other = seen.get(key);
          if (other && !SAME_NAME_IS_FINE.has([other, seed.id].sort().join(' '))) clashes.push(`${key} is ${other} and ${seed.id}`);
          seen.set(key, seed.id);
        }
      }
    }
    expect(clashes).toEqual([]);
  });
});
