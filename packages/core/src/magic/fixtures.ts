import { z } from 'zod';
import type { ConfigIssue, EngineLogic, MissingInfo } from '../engine.ts';
import { forLevel } from '../engine.ts';
import { pickText, type LocalizedText } from '../lang.ts';
import type { Library } from '../library.ts';
import { zCatalog, zResource, type Catalog, type FileRef, type Resource, type ResourceKind } from '../schema/index.ts';
import type { EngineRegistry } from './registry.ts';

/* Three tiny engines and a small library. Used by tests only: the real ones live in @zero1/engines and @zero1/content. */

export const NOW = '2026-05-20T10:00:00.000Z';
const same = (text: string): LocalizedText => ({ en: text, fr: text, ar: text });

export const fileRef = (seed: string): FileRef => ({ hash: seed.padEnd(64, '0'), mime: 'image/svg+xml', bytes: 100 });

interface Extra extends Partial<Omit<Resource, 'kind' | 'name'>> {
  kind?: ResourceKind;
}
export function resource(id: string, en: string, fr: string, ar: string, category: string, extra: Extra = {}): Resource {
  const name = { ...(en && { en }), ...(fr && { fr }), ...(ar && { ar }) };
  return zResource.parse({ id, version: 1, kind: 'object', name, category, createdAt: NOW, updatedAt: NOW, ...extra });
}

const farm = { kind: 'animal', subcategory: 'farm-animals', attributes: { habitat: 'farm' } } as const;
const wild = { kind: 'animal', subcategory: 'wild-animals' } as const;
const fruit = (color: string) => ({ attributes: { color }, tags: ['food'] });
export const RESOURCES: Resource[] = [
  resource('cow', 'Cow', 'Vache', 'بَقَرَة', 'animals', { ...farm, plural: { en: 'Cows', fr: 'Vaches', ar: 'أَبْقار' } }),
  resource('hen', 'Hen', 'Poule', 'دَجاجَة', 'animals', farm),
  resource('horse', 'Horse', 'Cheval', 'حِصان', 'animals', farm),
  resource('tiger', 'Tiger', 'Tigre', 'نَمِر', 'animals', { ...wild, attributes: { habitat: 'jungle' } }),
  resource('fish', 'Fish', 'Poisson', 'سَمَكَة', 'animals', { ...wild, attributes: {} }),
  resource('apple', 'Apple', 'Pomme', 'تُفّاحَة', 'fruits', fruit('red')),
  resource('banana', 'Banana', 'Banane', 'مَوْزَة', 'fruits', fruit('yellow')),
  resource('cherry', 'Cherry', 'Cerise', 'كَرَزَة', 'fruits', fruit('red')),
  resource('carrot', 'Carrot', 'Carotte', 'جَزَرَة', 'vegetables', fruit('orange')),
  resource('tractor', 'Tractor', 'Tracteur', 'جَرّار', 'vehicles', { attributes: { place: 'farm', color: 'red' }, ageRange: [6, 12] }),
  resource('fire-truck', 'Fire truck', 'Camion de pompiers', 'سَيّارَةُ إطْفاء', 'vehicles', { attributes: { color: 'red' } }),
  resource('car', 'Car', 'Voiture', 'سَيّارَة', 'vehicles', { attributes: { color: 'blue' } }),
  resource('rocket', 'Rocket', 'Fusée', 'صاروخ', 'space'),
  resource('planet', 'Planet', 'Planète', 'كَوْكَب', 'space'),
  ...[1, 2, 3, 12].map((value) => resource(`number-${value}`, String(value), String(value), String(value), 'numbers', { kind: 'number' })),
  resource('farm-scene', 'Farm', 'Ferme', 'مَزْرَعَة', 'places', { kind: 'background' }),
  resource('space-scene', 'Space', 'Espace', 'فَضاء', 'places', { kind: 'background' }),
  resource('fox', 'Fox', 'Renard', 'ثَعْلَب', 'animals', { kind: 'character' }),
  resource('secret', 'Secret cow', 'Vache secrète', 'سِرّ', 'animals', { status: 'draft' }),
];

const palette = { primary: 'red', secondary: 'red', accent: 'red' };
export const CATALOG: Catalog = zCatalog.parse({
  categories: [
    {
      id: 'animals',
      name: { en: 'Animals', fr: 'Animaux', ar: 'حَيَوانات' },
      color: '#111111',
      subcategories: [
        { id: 'farm-animals', name: { en: 'Farm animals', fr: 'Animaux de la ferme', ar: 'حَيَواناتُ المَزْرَعَة' } },
        { id: 'wild-animals', name: { en: 'Wild animals', fr: 'Animaux sauvages', ar: 'حَيَواناتٌ بَرِّيَّة' } },
      ],
    },
    { id: 'fruits', name: { en: 'Fruits', fr: 'Fruits', ar: 'فَواكِه' } },
    { id: 'vegetables', name: { en: 'Vegetables', fr: 'Légumes', ar: 'خُضار' } },
    { id: 'vehicles', name: { en: 'Vehicles', fr: 'Véhicules', ar: 'مَرْكَبات' } },
    { id: 'space', name: { en: 'Space', fr: 'Espace', ar: 'فَضاء' } },
    { id: 'numbers', name: { en: 'Numbers', fr: 'Nombres', ar: 'أَعْداد' } },
  ],
  attributes: [
    {
      id: 'habitat',
      name: { en: 'Home', fr: 'Habitat', ar: 'المَوْطِن' },
      question: same('Where do they live?'),
      values: [
        { id: 'farm', name: { en: 'Farm', fr: 'Ferme', ar: 'المَزْرَعَة' } },
        { id: 'jungle', name: { en: 'Jungle', fr: 'Jungle', ar: 'الأَدْغال' } },
      ],
    },
    {
      id: 'color',
      name: { en: 'Colour', fr: 'Couleur', ar: 'اللَّوْن' },
      question: same('Which colour?'),
      values: [
        { id: 'red', name: { en: 'Red', fr: 'Rouge', ar: 'أَحْمَر' } },
        { id: 'yellow', name: { en: 'Yellow', fr: 'Jaune', ar: 'أَصْفَر' } },
        { id: 'orange', name: { en: 'Orange', fr: 'Orange', ar: 'بُرْتُقالي' } },
      ],
    },
  ],
  themes: [
    { id: 'space', name: { en: 'Space', fr: 'Espace', ar: 'الفَضاء' }, palette, backgroundId: 'space-scene', characterId: 'fox', objectIds: ['rocket', 'planet'], music: 'stars' },
    { id: 'farm', name: { en: 'On the farm', fr: 'À la ferme', ar: 'في المَزْرَعَة' }, palette, backgroundId: 'farm-scene', objectIds: ['apple', 'tractor'] },
  ],
  templates: [
    { id: 'count-things', engineId: 'counting', name: { en: 'Count', fr: 'Compter', ar: 'نَعُدّ' }, description: {}, group: 'math', preset: { max: 7 } },
    { id: 'pairs', engineId: 'memory', name: { en: 'Memory' }, description: {}, group: 'matching' },
    { id: 'sort-by', engineId: 'sorting', name: { en: 'Sort', fr: 'Trier', ar: 'نُصَنِّف' }, description: {}, group: 'logic' },
  ],
});

export function library(resources: Resource[] = RESOURCES, catalog: Catalog = CATALOG): Pick<Library, 'catalog' | 'resource' | 'resources'> {
  return { catalog, resources: () => resources, resource: (id) => resources.find((one) => one.id === id) };
}
export const pick = (...ids: string[]) => ids.map((id) => RESOURCES.find((one) => one.id === id)!);

const zCounting = z.object({ objects: z.array(z.string()), max: z.number().max(20).default(5), rounds: z.record(z.string(), z.number()).default({ 1: 3, 2: 4, 3: 5 }) });
type Counting = z.infer<typeof zCounting>;
/** Its pictures are decoration. Version one called them `things`. */
export const counting: EngineLogic<Counting, { objectId: string; count: number }> = {
  id: 'counting',
  version: '2.1.0',
  name: { en: 'Counting', fr: 'Compter', ar: 'العَدّ' },
  description: same('Count'),
  schema: zCounting,
  createConfig: ({ resources, preset }) => zCounting.parse({ objects: resources.map((one) => one.id), ...preset }),
  instructions: () => same('How many?'),
  resourceIds: (config) => config.objects,
  slots: [],
  settings: [],
  validate: ({ objects }, { lang, resource: find }) => {
    const issues: ConfigIssue[] = objects.length === 0 ? [{ level: 'error', slotId: 'objects', message: { en: 'Add something to count.' } }] : [];
    const nameless = objects.filter((id) => find(id) && !find(id)!.name[lang]);
    return [...issues, ...nameless.map((id): ConfigIssue => ({ level: 'warning', resourceId: id, message: { en: `No name in ${lang}` } }))];
  },
  plan: ({ objects, max, rounds }, { rng, difficulty, resource: find }) => {
    const usable = objects.filter(find);
    if (usable.length === 0) return [];
    const count = forLevel({ 1: rounds[1], 2: rounds[2], 3: rounds[3] }, difficulty);
    return Array.from({ length: count }, () => ({ objectId: rng.pick(usable), count: rng.int(1, max) }));
  },
  suggest: ({ resources, lang }) => ({
    ideas: resources.map((one, index) => ({
      id: `count:${one.id}`,
      templateId: 'count-things',
      engineId: 'counting',
      title: { en: `Count: ${pickText(one.name, lang)}` },
      reason: {},
      config: { objects: [one.id] },
      score: 0.9 - index / 100,
    })),
    missing: resources.filter((one) => !one.name.ar).map((one): MissingInfo => ({ resourceId: one.id, field: { kind: 'name', lang: 'ar' }, unlocks: same('Count in Arabic') })),
  }),
  retheme: (config, objectIds) => ({ ...config, objects: objectIds.slice(0, Math.max(1, config.objects.length)) }),
  migrate: (config) => {
    const old = config as { things?: string[]; objects?: string[] };
    old.objects = old.things ?? old.objects;
    delete old.things;
    return old;
  },
};

const zMemory = z.object({ items: z.array(z.string()) });
/** Its pictures are what is learned. It plans one round and knows nothing about the rules. */
export const memory: EngineLogic<z.infer<typeof zMemory>, { cards: string[] }> = {
  id: 'memory',
  version: '1.2.0',
  name: { en: 'Memory', fr: 'Mémoire', ar: 'الذّاكِرَة' },
  description: same('Pairs'),
  schema: zMemory,
  createConfig: ({ resources }) => ({ items: resources.map((one) => one.id) }),
  instructions: () => same('Find the pairs'),
  resourceIds: (config) => config.items,
  slots: [],
  settings: [],
  validate: ({ items }, { difficulty }) => (items.length < difficulty * 2 ? [{ level: 'error', slotId: 'items', message: { en: `Add ${difficulty * 2} pictures.` } }] : []),
  plan: ({ items }, { rng }) => [{ cards: rng.shuffle([...items, ...items]) }],
  suggest: ({ resources }) => ({
    ideas:
      resources.length < 2
        ? []
        : [
            { id: 'pairs', templateId: 'pairs', engineId: 'memory', title: { en: 'Find the pairs' }, reason: {}, config: { items: resources.map((one) => one.id) }, score: 0.8 },
            { id: 'pairs-few', templateId: 'pairs', engineId: 'memory', title: { en: 'Find a few pairs' }, reason: {}, config: { items: resources.slice(1).map((one) => one.id) }, score: 0.6 },
          ],
    missing: resources.filter((one) => !one.name.ar).map((one): MissingInfo => ({ resourceId: one.id, field: { kind: 'name', lang: 'ar' }, unlocks: same('Memory in Arabic') })),
  }),
  retheme: () => null,
};

const zSorting = z.object({ attributeId: z.string(), items: z.array(z.string()) });
export const sorting: EngineLogic<z.infer<typeof zSorting>, { items: string[] }> = {
  id: 'sorting',
  version: '1.0.0',
  name: { en: 'Sorting', fr: 'Tri', ar: 'التَّصْنيف' },
  description: same('Sort'),
  schema: zSorting,
  createConfig: ({ resources, catalog }) => ({ attributeId: catalog.attributes[0]?.id ?? '', items: resources.map((one) => one.id) }),
  instructions: () => same('Sort'),
  resourceIds: (config) => config.items,
  slots: [],
  settings: [],
  validate: () => [],
  plan: ({ items }) => [{ items }],
  suggest: ({ resources, catalog }) => {
    const all = catalog.attributes.map(({ id }) => ({ id, having: resources.filter((one) => one.attributes[id]) }));
    const usable = all.filter(({ having }) => having.length >= 2);
    return {
      ideas: usable.map(({ id, having }) => ({
        id,
        templateId: 'sort-by',
        engineId: 'sorting',
        title: { en: `Sort by ${id}` },
        reason: {},
        config: { attributeId: id, items: having.map((one) => one.id) },
        score: having.length / resources.length,
      })),
      missing: usable.flatMap(({ id, having }) =>
        resources
          .filter((one) => !having.includes(one))
          .map((one): MissingInfo => ({ resourceId: one.id, field: { kind: 'attribute', attributeId: id }, unlocks: { en: `Sort by ${id}` } })),
      ),
    };
  },
};

export const ENGINES: EngineRegistry = { counting, memory, sorting };
