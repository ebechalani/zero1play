import { checkActivity, createActivity, ideasForRequest, ideasToActivities, matchResources, parseTeacherRequest, runMagic, themeForRequest, type EngineRegistry } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { describe, expect, test } from 'vitest';
import { contentLibrary } from './demo/content.ts';
import { sampleOf } from './editor/samples.ts';
import { fitRequest } from './magic.ts';

const library = contentLibrary();
const engines: EngineRegistry = ENGINES;
const NOW = '2026-01-01T00:00:00.000Z';

/** From a sentence to finished activities, as the Magic screen does it. */
function answer(sentence: string) {
  const request = parseTeacherRequest(sentence);
  const resources = matchResources(request, library).slice(0, 10);
  const lang = request.lang ?? request.writtenIn;
  let id = 0;
  const context = { resources, catalog: library.catalog, engines, lang, now: NOW, makeId: (prefix: string) => `${prefix}-${++id}` };
  const ideas = ideasForRequest(runMagic(context).ideas, request);
  const theme = themeForRequest(request, library.catalog);
  return { request, pictures: resources.map((resource) => resource.id), activities: ideasToActivities(ideas, context).map((activity) => fitRequest(activity, request, theme, engines)) };
}

describe('what a request asks for besides pictures', () => {
  test('numbers become the limits of a counting game', () => {
    const template = library.catalog.templates.find((one) => one.id === 'count-objects')!;
    const activity = createActivity({ engine: ENGINES.counting, template, resources: [library.resource('apple')!], catalog: library.catalog, lang: 'en', now: NOW, id: 'a' });
    const { config } = fitRequest(activity, { range: [3, 9], age: null, difficulty: null, lang: null }, null, engines);
    const setting = (id: string, level: 1 | 2 | 3) => ENGINES.counting.settings.find((spec) => spec.id === id)!.get(config as never, level);
    expect([1, 2, 3].map((level) => [setting('min', level as 1), setting('max', level as 1)])).toEqual([[3, 6], [3, 9], [3, 9]]);
  });

  test('games without numbers are left alone', () => {
    const template = library.catalog.templates.find((one) => one.id === 'memory-pictures')!;
    const activity = createActivity({ engine: ENGINES.memory, template, resources: ['cow', 'hen'].map((id) => library.resource(id)!), catalog: library.catalog, lang: 'en', now: NOW, id: 'a' });
    expect(fitRequest(activity, { range: [1, 5], age: null, difficulty: null, lang: null }, null, engines)).toEqual(activity);
  });
});

describe('sentences of teachers', () => {
  test.each([
    ['Count farm animals up to 5', 'counting', 'cow'],
    ['A memory game with fruit', 'memory', 'apple'],
    ['Compter les animaux de la ferme jusqu’à 5', 'counting', 'cow'],
    ['Un jeu de mémoire avec des fruits', 'memory', 'apple'],
    ['لعبة ذاكرة عن الفواكه', 'memory', 'apple'],
  ])('%s', (sentence, engineId, picture) => {
    const { activities, pictures } = answer(sentence);
    expect(pictures).toContain(picture);
    expect(activities[0]?.engine.id).toBe(engineId);
    for (const activity of activities) expect(checkActivity(activity, library, engines).filter((issue) => issue.level === 'error')).toEqual([]);
  });

  test('age, level, language and scene are taken over', () => {
    const { activities } = answer('An easy French memory game with animals in space for 4 year olds');
    expect(activities[0]).toMatchObject({ ageRange: [4, 4], difficulty: 1, languages: ['fr'], scene: { themeId: 'space' } });
  });
});

describe('the gallery', () => {
  // Sounds are files that the audio build makes. Without them there is no game with sounds.
  const hasSounds = library.resources().some((resource) => resource.sounds.length > 1);
  const templates = library.catalog.templates.filter((template) => template.enabled && (hasSounds || template.id !== 'sounds-pick'));
  test.each(templates.map((template) => [template.id, template] as const))('%s has a cover that would work as a game', (_, template) => {
    const sample = sampleOf(template, library, engines)!;
    expect(checkActivity(sample, library, engines).filter((issue) => issue.level === 'error')).toEqual([]);
    expect(engines[sample.engine.id].plan).toBeTypeOf('function');
  });
});
