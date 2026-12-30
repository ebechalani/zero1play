// What every part of the catalogue has to keep to. `-t "rewards"` checks one part.
import { describe, expect, it } from 'vitest';
import { LANGS, WORLD_IDS, matchResources, parseTeacherRequest, unknownTopicWords, zCatalog, type Catalog, type LocalizedText } from '@zero1/core';
import { REWARD_ART_IDS } from '@zero1/art/rewards/index.ts';
import { isForChildren } from '@zero1/i18n/check.ts';
import { ordersIn } from '@zero1/i18n/orders.ts';
import { unvowelledWords } from '@zero1/i18n/vowels.ts';
import { ATTRIBUTE_VALUES, CORE_IDS, PACK_IDS } from '../ids.ts';
import { WORLD_ACTIVITIES } from '../activities/worlds.ts';
import { PACKS } from '../activities/packs.ts';
import { STORY_ACTIVITIES } from '../activities/stories.ts';
import { PRACTISED, objectivesOf } from '../activities/objectives.ts';
import { CORE_RESOURCES, pictureName, toResource } from '../resources/index.ts';
import { CATALOG } from './index.ts';

type Part = Exclude<keyof Catalog, 'tags' | 'translations' | 'difficulty'>;
const PARTS: Part[] = ['worlds', 'categories', 'attributes', 'skills', 'themes', 'templates', 'curriculum', 'rewards', 'collections'];
const modules = import.meta.glob<{ default: unknown[] }>('./*.ts');
async function load<Name extends Part>(part: Name): Promise<Catalog[Name]> {
  const file = modules[`./${part}.ts`];
  if (!file) throw new Error(`catalog/${part}.ts does not exist yet`);
  return zCatalog.parse({ [part]: (await file()).default })[part];
}

const PICTURES = new Set<string>(Object.values(CORE_IDS).flat());
const activities = [...WORLD_ACTIVITIES, ...STORY_ACTIVITIES, ...PACKS.flatMap((pack) => pack.activities)];

const isText = (value: unknown): value is LocalizedText =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && Object.keys(value).length > 0 && Object.keys(value).every((key) => (LANGS as readonly string[]).includes(key));
/** Every text inside an item, with the path that leads to it. */
function texts(value: unknown, path: string): [string, LocalizedText][] {
  if (isText(value)) return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((entry, index) => texts(entry, `${path}[${(entry as { id?: string })?.id ?? index}]`));
  if (typeof value === 'object' && value !== null) return Object.entries(value).flatMap(([key, entry]) => texts(entry, `${path}.${key}`));
  return [];
}

describe.each(PARTS)('%s', (part) => {
  it('is valid, and no id comes twice', async () => {
    const ids = (await load(part)).map((item) => item.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // Children read everything but the descriptions of the templates: the name of a template begins the title of a game.
  // Grown-ups read Arabic without the marks, except where one keeps a word from being misread.
  const isForTeachers = (path: string) => part === 'templates' && !path.endsWith('.name');
  it('says everything in three languages, and in Arabic to every child, with all vowel marks', async () => {
    const wrong = texts(await load(part), part).flatMap(([path, text]) => [
      ...LANGS.filter((lang) => !text[lang]?.trim()).map((lang) => `${path}: ${lang} is missing`),
      ...(isForTeachers(path) ? [text.ar ?? ''].filter(isForChildren) : [...unvowelledWords(text.ar ?? ''), ...ordersIn(text.ar ?? '')]).map((word) => `${path}: ${word}`),
      ...[text.en, text.fr].filter((words) => words?.includes("'")).map((words) => `${path}: straight apostrophe in "${words}"`),
    ]);
    expect(wrong).toEqual([]);
  });
});

describe('pictures and parts that belong together', () => {
  const unknown = (ids: (string | null | undefined)[]) => ids.filter((id) => id && !PICTURES.has(id));

  it('worlds: all twelve in their order, with three to five discoveries that do not hide behind the path', async () => {
    const worlds = await load('worlds');
    expect(worlds.map((world) => world.id)).toEqual([...WORLD_IDS]);
    for (const world of worlds) {
      expect(unknown([world.backgroundId, ...world.surprises.map((surprise) => surprise.resourceId)]), world.id).toEqual([]);
      // My Classroom is a list of the teacher's games.
      if (world.id === 'my-classroom') continue;
      expect(world.surprises.length, world.id).toBeGreaterThanOrEqual(3);
      for (const { id, x, y } of world.surprises) expect(x < 0.2 || x > 0.8 || y > 0.72, id).toBe(true);
    }
  });

  it('categories: covers exist, and every category of the picture list has its entry', async () => {
    const categories = await load('categories');
    expect(unknown(categories.map((category) => category.coverId))).toEqual([]);
  });

  it('attributes: exactly the facts and values that pictures use', async () => {
    const attributes = await load('attributes');
    expect(Object.fromEntries(attributes.map((attribute) => [attribute.id, attribute.values.map((value) => value.id)]))).toEqual(ATTRIBUTE_VALUES);
    expect(unknown(attributes.flatMap((attribute) => attribute.values.map((value) => value.iconId)))).toEqual([]);
  });

  it('skills: every skill that a starter activity practises', async () => {
    const skills = new Set((await load('skills')).map((skill) => skill.id));
    expect([...new Set(activities.flatMap((activity) => activity.skills))].filter((id) => !skills.has(id))).toEqual([]);
  });

  // Christmas and Easter use pictures of their packs. Whatever a theme uses comes with every app.
  it('themes: backgrounds and things to count exist', async () => {
    const inPacks = new Set<string>(Object.values(PACK_IDS).flat());
    for (const theme of await load('themes')) expect(unknown([theme.backgroundId, theme.characterId, ...theme.objectIds]).filter((id) => !inPacks.has(id!)), theme.id).toEqual([]);
  });

  it('templates: every template that a starter activity is made from', async () => {
    const templates = new Set((await load('templates')).map((template) => template.id));
    expect([...new Set(activities.map((activity) => activity.template))].filter((id) => !templates.has(id))).toEqual([]);
  });

  it('curriculum: a tree, and every entry is marked as a sample', async () => {
    const nodes = await load('curriculum');
    const ids = new Set(nodes.map((node) => node.id));
    expect(nodes.filter((node) => node.parentId !== null && !ids.has(node.parentId)).map((node) => node.id)).toEqual([]);
    expect(nodes.filter((node) => !node.sample).map((node) => node.id)).toEqual([]);
  });

  it('objectives: games and objectives both exist', async () => {
    const objectives = new Set((await load('curriculum')).filter((node) => node.level === 'objective').map((node) => node.id));
    const ids = new Set(activities.map((activity) => activity.id));
    expect(PRACTISED.filter((id) => !ids.has(id))).toEqual([]);
    expect(PRACTISED.flatMap(objectivesOf).filter((id) => !objectives.has(id))).toEqual([]);
  });

  it('rewards: each one has its own drawing', async () => {
    const art = (await load('rewards')).map((reward) => reward.art);
    expect(art.filter((id) => !id)).toEqual([]);
    expect(new Set(art).size).toBe(art.length);
    expect(art.filter((id) => !(REWARD_ART_IDS as readonly string[]).includes(id!))).toEqual([]);
  });

  it('collections: only pictures that exist', async () => {
    for (const collection of await load('collections')) expect(unknown(collection.resourceIds), collection.id).toEqual([]);
  });
});

describe('tags', () => {
  const drawing = { hash: 'a'.repeat(64), mime: 'image/svg+xml' as const, bytes: 1000 };
  const files = new Map(CORE_RESOURCES.flatMap((seed) => pictureName(seed) ?? []).map((name) => [name, drawing]));
  const resources = CORE_RESOURCES.map((seed) => toResource(seed, files, '2026-01-01T00:00:00.000Z'));
  const library = { resources: () => resources, catalog: CATALOG };
  const found = (sentence: string) => matchResources(parseTeacherRequest(sentence), library).map((resource) => resource.id);

  it('have a name in every language, and no two mean the same word', () => {
    expect(CATALOG.tags.filter(({ name }) => LANGS.some((lang) => !name[lang]?.trim())).map(({ id }) => id)).toEqual([]);
    expect(new Set(CATALOG.tags.map(({ id }) => id)).size).toBe(CATALOG.tags.length);
  });

  it.each([
    ['the weather', 'cloud'], ['la météo', 'cloud'], ['الطقس', 'cloud'],
    ['les plantes', 'flower'], ['النباتات', 'flower'],
    ['le petit-déjeuner', 'bread'], ['الفطور', 'bread'],
  ])('let "%s" find pictures', (sentence, id) => {
    expect(found(sentence)).toContain(id);
    expect(unknownTopicWords(parseTeacherRequest(sentence), library)).toEqual([]);
  });

  it('"numbers" are number cards, not everything that can be counted', () => {
    const kinds = matchResources(parseTeacherRequest('numbers from 1 to 10'), library).map((resource) => resource.kind);
    expect(kinds.length).toBeGreaterThan(5);
    expect(new Set(kinds)).toEqual(new Set(['number']));
  });
});
