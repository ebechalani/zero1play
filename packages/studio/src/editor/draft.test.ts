import { createActivity, type Activity, type Lang, type ResourceKind } from '@zero1/core';
import { CATALOG, library as someLibrary, NOW, pick, resource, RESOURCES } from '@zero1/core/magic/fixtures.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { describe, expect, it } from 'vitest';
import { inAnotherGame, linesOf, openDraft, placeAt, slotFor, unnamed, withLines, withPictures } from './draft.ts';

const library = someLibrary();
const template = (id: string) => CATALOG.templates.find((one) => one.id === id)!;
function make(engineId: keyof typeof ENGINES, templateId: string | null, ...ids: string[]): Activity {
  return createActivity({ engine: ENGINES[engineId], template: templateId ? template(templateId) : null, resources: pick(...ids), catalog: CATALOG, lang: 'en', now: NOW, id: 'act-1' });
}
const draftOf = (activity: Activity) => openDraft(activity, ENGINES).draft!;

describe('choosing pictures', () => {
  it('keeps the order and drops repetitions', () => {
    const draft = draftOf(make('memory', 'pairs', 'cow', 'hen'));
    const next = withPictures(draft, draft.engine.slots[0], ['hen', 'cow', 'hen', 'tiger'], library);
    expect(next.config.items).toEqual(['hen', 'cow', 'tiger']);
  });

  it('gives the game a title that follows the pictures, until somebody writes their own', () => {
    const draft = draftOf(make('memory', 'pairs', 'cow', 'hen', 'horse', 'tiger'));
    expect(draft.activity.title.en).toBe('Memory: Animals');
    const fruit = withPictures(draft, draft.engine.slots[0], ['apple', 'banana', 'cherry', 'carrot'], library);
    expect(fruit.title).toMatchObject({ en: 'Memory: Fruits and Vegetables', ar: expect.stringContaining('فَواكِه') });

    const own = { ...draft.activity, title: { ...draft.activity.title, en: 'My animals' } };
    const changed = withPictures(draftOf(own), draft.engine.slots[0], ['apple', 'banana', 'cherry', 'carrot'], library);
    expect(changed.title.en).toBe('My animals');
    expect(changed.title.fr).toMatch(/Fruits/);
  });

  it('adjusts the ages in the same way', () => {
    const draft = draftOf(make('memory', null, 'cow', 'hen'));
    const slot = draft.engine.slots[0];
    expect(withPictures(draft, slot, ['cow', 'tractor'], library).ageRange).toEqual([6, 12]);
    const own = draftOf({ ...draft.activity, ageRange: [4, 5] });
    expect(withPictures(own, slot, ['cow', 'tractor'], library).ageRange).toEqual([4, 5]);
  });

  it('puts pictures where they are dropped', () => {
    expect(placeAt(['a', 'b', 'c'], ['x'], 1)).toEqual(['a', 'x', 'b', 'c']);
    expect(placeAt(['a', 'b', 'c'], ['a'], 3)).toEqual(['b', 'c', 'a']);
    expect(placeAt(['a', 'b', 'c'], ['c'], 0)).toEqual(['c', 'a', 'b']);
    expect(placeAt(['a', 'b', 'c'], ['b'], 1)).toEqual(['a', 'b', 'c']);
    expect(placeAt([], ['a', 'b'], 0)).toEqual(['a', 'b']);
  });

  it('finds the slot for a picture', () => {
    const draft = draftOf(make('robot-grid', null));
    const [cow] = pick('cow');
    expect(slotFor(draft, cow, 'walls')?.id).toBe('walls');
    // A single place is simply taken over.
    const goal = draftOf(withPictures(draft, draft.engine.slots.find(({ id }) => id === 'goal')!, ['apple'], library));
    expect(slotFor(goal, cow, 'goal')?.id).toBe('goal');
    // A sound is no picture.
    expect(slotFor(draft, resource('bell', 'Bell', '', '', 'x', { kind: 'sound' as ResourceKind }), 'goal')).toBeNull();
  });
});

describe('another game with the same pictures', () => {
  it('keeps the pictures, the scene and the children it is made for', () => {
    const first = { ...make('memory', 'pairs', 'cow', 'hen', 'horse', 'apple', 'banana', 'cherry'), difficulty: 2 as const, scene: { backgroundId: 'space-scene', characterId: 'fox', themeId: null, music: null } };
    const second = inAnotherGame(draftOf(first), template('count-things'), { engines: ENGINES, library, lang: 'en', id: 'act-2', now: NOW })!;
    expect(second).toMatchObject({ id: 'act-2', templateId: 'count-things', difficulty: 2, scene: first.scene });
    expect(second.engine.id).toBe('counting');
    expect(second.config.objects).toEqual(['cow', 'hen', 'horse', 'apple', 'banana', 'cherry']);
    expect(second.title.en).toMatch(/^Count/);
  });
});

describe('texts', () => {
  it('knows which names are missing in the languages of the game', () => {
    const nameless = { ...RESOURCES[0], id: 'thing', name: { en: 'Thing' } };
    const more = someLibrary([...RESOURCES, nameless]);
    const activity = { ...createActivity({ engine: ENGINES.memory, resources: [nameless, ...pick('cow')], catalog: CATALOG, lang: 'en', now: NOW, id: 'x' }), languages: ['en', 'ar'] as Lang[] };
    expect(unnamed(draftOf(activity), more)).toEqual([{ resourceId: 'thing', langs: ['ar'] }]);
  });

  it('edits one language of a list of sentences', () => {
    const texts = withLines([], 'en', 'Well done!\nYou found it!');
    expect(texts).toEqual([{ en: 'Well done!' }, { en: 'You found it!' }]);
    const both = withLines(texts, 'ar', 'أحسنت');
    expect(both).toEqual([{ en: 'Well done!', ar: 'أحسنت' }, { en: 'You found it!' }]);
    expect(linesOf(both, 'ar')).toBe('أحسنت');
    expect(withLines(both, 'en', '')).toEqual([{ ar: 'أحسنت' }]);
    // An empty line in the middle stays while somebody is still typing.
    expect(linesOf(withLines([], 'en', 'a\n\nb'), 'en')).toBe('a\n\nb');
  });
});
