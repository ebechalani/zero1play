// The whole starter collection, played through the engines the way children will meet it.
import { describe, expect, it } from 'vitest';
import { checkActivity, composePacks, createActivity, hasLevels, LANGS, planActivity, slotToFill, type Activity, type AdminItem, type Difficulty, type EngineRegistry, type FileRef, type Resource } from '@zero1/core';
import { unvowelledWords } from '@zero1/i18n/vowels.ts';
import { CATALOG, starterItems } from '@zero1/content';
import { CORE_RESOURCES, PACK_RESOURCES } from '@zero1/content/resources/index.ts';
import { pictureName } from '@zero1/content/resources/define.ts';
import { SOUNDS } from '../../content/sounds/index.ts';
import { ENGINES } from './logic.ts';

const engines: EngineRegistry = ENGINES;
const now = '2026-01-01T00:00:00.000Z';
const file = (name: string, mime: FileRef['mime']): FileRef => ({ hash: Buffer.from(name.padEnd(32, '-')).toString('hex').slice(0, 64), mime, bytes: 1000 });
const pictures = [...CORE_RESOURCES, ...Object.values(PACK_RESOURCES).flat()].flatMap((seed) => pictureName(seed) ?? []);
const files = new Map([
  ...pictures.map((name) => [name, file(name, 'image/svg+xml')] as const),
  ...SOUNDS.map(({ id }) => [`sounds/${id}`, file(id, 'audio/wav')] as const),
]);

const items = starterItems({ files, engines: ENGINES, now });
const of = <T>(kind: string) => items.filter((item) => item.kind === kind).map((item) => item.data as T);
const activities = of<Activity>('activity');
const resources = new Map(of<Resource>('resource').map((resource) => [resource.id, resource]));
const library = { resource: (id: string) => resources.get(id), catalog: CATALOG };

describe('every game of the starter collection', () => {
  it.each(activities.map((activity) => [activity.engine.id, activity.id, activity] as const))('%s: %s has nothing to complain about, at any level, in any of its languages', (_, __, activity) => {
    expect(checkActivity(activity, library, ENGINES).map(({ message }) => message.en)).toEqual([]);
    for (const lang of activity.languages) {
      for (const difficulty of [1, 2, 3] as Difficulty[]) {
        const options = { lang, difficulty, numerals: 'western' as const };
        for (const seed of [1, 2, 3]) expect(planActivity(activity, ENGINES, library, { ...options, seed }).rounds.length, `${lang}, level ${difficulty}`).toBeGreaterThan(0);
      }
    }
  });

  it('is another one at every level, and only free play has no levels', () => {
    const odd = activities.filter((activity) => {
      const [easy, medium, hard] = ([1, 2, 3] as const).map((difficulty) =>
        JSON.stringify([1, 2, 3].map((seed) => planActivity(activity, ENGINES, library, { lang: activity.languages[0], numerals: 'western', difficulty, seed }).rounds)),
      );
      return hasLevels(activity, ENGINES) ? easy === medium || medium === hard : easy !== medium || medium !== hard;
    });
    expect(odd.map(({ id }) => id)).toEqual([]);
  });

  it('belongs to a template, and every template that teachers can choose is used at least once', () => {
    const used = new Set(activities.map((activity) => activity.templateId));
    expect(CATALOG.templates.filter((template) => template.enabled && !used.has(template.id)).map(({ id }) => id)).toEqual([]);
  });
});

it('asks a teacher for pictures only where a new game cannot begin without them', () => {
  const stuck = CATALOG.templates.filter((template) => {
    const about = { engine: engines[template.engineId], template, catalog: CATALOG };
    if (slotToFill(about)) return false;
    const activity = createActivity({ ...about, resources: [], lang: 'en', now, id: 'act_new' });
    return checkActivity(activity, library, engines).some(({ level }) => level === 'error');
  });
  // Nobody but the teacher can write these questions.
  expect(stuck.map(({ id }) => id)).toEqual(['my-own-questions']);
});

it('makes complete packs without a single problem', () => {
  const stored = items.map((item): AdminItem => ({ kind: item.kind, id: item.id, version: 1, status: item.status, inCore: item.inCore, data: item.data, updatedAt: now, updatedBy: 'Test' }) as AdminItem);
  const { packs, problems } = composePacks({ items: stored, engines: ENGINES });
  expect(problems.map(({ message, id }) => `${id}: ${message.en}`)).toEqual([]);
  expect(packs.length).toBe(1 + of('pack').length);
});

/** Every text inside something, with the way to it. */
function* textsIn(value: unknown, path: string): Generator<[string, Partial<Record<string, string>>]> {
  if (value === null || typeof value !== 'object') return;
  if ('en' in value && typeof value.en === 'string') yield [path, value as Partial<Record<string, string>>];
  else for (const [key, part] of Object.entries(value)) if (key !== 'voice' && key !== 'audio') yield* textsIn(part, `${path}.${key}`);
}

describe('the words of games, lessons, stories and packs', () => {
  const texts = items
    .filter(({ kind }) => ['activity', 'sequence', 'mission', 'pack', 'resource'].includes(kind))
    .flatMap(({ id, data }) => [...textsIn(data, id)]);
  // What the friend says at the start, and in every round that asks for something else.
  const spoken = activities.flatMap((activity) =>
    ([1, 2, 3] as const).flatMap((level) => {
      const engine = engines[activity.engine.id];
      const { rounds } = planActivity(activity, ENGINES, library, { lang: activity.languages[0], numerals: 'western', difficulty: level, seed: 1 });
      return [undefined, ...rounds].map((round, index) => [`${activity.id}.engine.${level}.${index}`, engine.instructions(activity.config, level, round)] as const);
    }),
  );

  it('exist in all three languages', () => {
    expect([...texts, ...spoken].flatMap(([path, text]) => LANGS.filter((lang) => !text[lang]?.trim()).map((lang) => `${path}: ${lang}`))).toEqual([]);
  });
  it('have all vowel marks in Arabic, because children read and hear them', () => {
    expect([...texts, ...spoken].flatMap(([path, text]) => unvowelledWords(text.ar ?? '').map((word) => `${path}: ${word}`))).toEqual([]);
  });
  it('use the curved apostrophe', () => {
    expect(texts.filter(([, text]) => /['`]/.test(`${text.en}${text.fr}`)).map(([path]) => path)).toEqual([]);
  });
});
