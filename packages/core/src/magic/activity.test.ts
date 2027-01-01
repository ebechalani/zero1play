import { describe, expect, it } from 'vitest';
import { zActivity, type Activity } from '../schema/index.ts';
import { activityFiles, createActivity, duplicateActivity, freezeActivity, usedResourceIds, type CreateActivityInput } from './activity.ts';
import { CATALOG, counting, ENGINES, fileRef, library, memory, NOW, pick, resource, RESOURCES } from './fixtures.ts';

const template = (id: string) => CATALOG.templates.find((one) => one.id === id)!;
const create = (changes: Partial<CreateActivityInput> = {}) =>
  createActivity({ engine: counting, resources: pick('cow', 'hen'), catalog: CATALOG, lang: 'en', now: NOW, id: 'act_1', ...changes });

describe('createActivity', () => {
  it('makes a complete activity that passes the schema unchanged', () => {
    const activity = create({ template: template('count-things') });
    expect(zActivity.parse(activity)).toEqual(activity);
    expect(activity).toMatchObject({
      id: 'act_1',
      engine: { id: 'counting', version: '2.1.0' },
      templateId: 'count-things',
      origin: 'teacher',
      createdAt: NOW,
      config: { objects: ['cow', 'hen'], max: 7, rounds: { 1: 3, 2: 4, 3: 5 } },
    });
  });

  describe('title', () => {
    const title = (...ids: string[]) => create({ template: template('count-things'), resources: pick(...ids) }).title;
    it('names what the pictures have in common, in three languages', () => {
      expect(title('cow', 'hen', 'horse')).toEqual({ en: 'Count: Farm animals', fr: 'Compter\u00A0: Animaux de la ferme', ar: 'نَعُدّ: حَيَواناتُ المَزْرَعَة' });
      expect(title('cow', 'tiger').en).toBe('Count: Animals');
    });
    it('names the pictures when there are only a few, and one picture in the plural', () => {
      expect(title('apple', 'cow', 'car')).toEqual({ en: 'Count: Apple, Cow and Car', fr: 'Compter\u00A0: Pomme, Vache et Voiture', ar: 'نَعُدّ: تُفّاحَة وبَقَرَة وسَيّارَة' });
      expect(title('cow').en).toBe('Count: Cows');
      expect(title('hen').en).toBe('Count: Hen');
    });
    it('names up to three groups, and nothing when there are more or none', () => {
      expect(title('apple', 'banana', 'cow', 'hen').en).toBe('Count: Fruits and Animals');
      expect(title('apple', 'cow', 'car', 'rocket')).toEqual({ en: 'Count', fr: 'Compter', ar: 'نَعُدّ' });
      expect(title().en).toBe('Count');
    });
    it('fills languages that a template was not named in with the name of the engine', () => {
      expect(create({ engine: memory, template: template('pairs') }).title).toEqual({
        en: 'Memory: Farm animals',
        fr: 'Mémoire\u00A0: Animaux de la ferme',
        ar: 'الذّاكِرَة: حَيَواناتُ المَزْرَعَة',
      });
    });
    it('can be chosen by the teacher', () => {
      expect(create({ title: 'Ma ferme', lang: 'fr' }).title).toEqual({ fr: 'Ma ferme' });
      expect(create({ title: { en: 'Mine' } }).title).toEqual({ en: 'Mine' });
      expect(create({ title: '' }).title.en).toBe('Counting: Farm animals');
    });
    it('works without a catalogue', () => {
      const empty = { ...CATALOG, categories: [], themes: [], templates: [] };
      expect(create({ catalog: empty }).title.en).toBe('Counting: Cow and Hen');
      expect(create({ catalog: empty, resources: pick('cow', 'hen', 'horse', 'tiger') }).title.en).toBe('Counting');
    });
  });

  it('finds a scene that suits most pictures', () => {
    expect(create().scene).toEqual({ backgroundId: 'farm-scene', characterId: null, themeId: 'farm', music: null });
    expect(create({ resources: pick('rocket', 'planet', 'cow') }).scene).toEqual({ backgroundId: 'space-scene', characterId: 'fox', themeId: 'space', music: 'stars' });
    expect(create({ resources: pick('cherry', 'carrot', 'car') }).scene).toEqual({ backgroundId: null, characterId: null, themeId: null, music: null });
    expect(create({ resources: [] }).scene.themeId).toBeNull();
  });
  it('uses a background among the pictures as the scene, not as something to count', () => {
    const activity = create({ resources: pick('cow', 'space-scene') });
    expect(activity.config.objects).toEqual(['cow']);
    expect(activity.scene).toMatchObject({ backgroundId: 'space-scene', themeId: 'space' });
    const lone = resource('beach', 'Beach', '', '', 'places', { kind: 'background' });
    expect(create({ resources: [lone] }).scene).toEqual({ backgroundId: 'beach', characterId: null, themeId: null, music: null });
  });
  it("offers the languages in which every picture has a name, and always the teacher's own", () => {
    expect(create().languages).toEqual(['en', 'fr', 'ar']);
    const nameless = resource('drone', 'Drone', '', '', 'vehicles');
    expect(create({ resources: [nameless] }).languages).toEqual(['en']);
    expect(create({ resources: [nameless], lang: 'ar' }).languages).toEqual(['en', 'ar']);
  });
  it('suits the ages of all pictures, or joins them when they contradict each other', () => {
    expect(create({ resources: pick('cow', 'tractor') }).ageRange).toEqual([6, 12]);
    const baby = resource('rattle', 'Rattle', '', '', 'toys', { ageRange: [3, 4] });
    expect(create({ resources: [baby, ...pick('tractor')] }).ageRange).toEqual([3, 12]);
    expect(create({ resources: [] }).ageRange).toEqual([3, 8]);
  });
  it('does not lose what a teacher began when the content is not complete yet', () => {
    const activity = create({ template: { ...template('count-things'), preset: {} }, engine: { ...counting, createConfig: () => ({ objects: ['cow'], max: 99, rounds: {} }) } });
    expect(activity.config).toMatchObject({ objects: ['cow'], max: 99 });
  });
});

describe('usedResourceIds', () => {
  const activity = create({ resources: pick('rocket', 'planet') });
  it('lists content, background and character once', () => {
    expect(usedResourceIds(activity, ENGINES)).toEqual(['rocket', 'planet', 'space-scene', 'fox']);
    expect(usedResourceIds({ ...activity, scene: { ...activity.scene, characterId: 'rocket' } }, ENGINES)).toEqual(['rocket', 'planet', 'space-scene']);
  });
  it('reads activities of older engine versions', () => {
    const old = { ...activity, engine: { id: 'counting', version: '1.0.0' }, config: { things: ['cow'] } };
    expect(usedResourceIds(old, ENGINES)).toContain('cow');
    expect(old.config).toEqual({ things: ['cow'] });
  });
  it('counts every frozen copy when the engine is unknown or the content cannot be read', () => {
    const frozen = freezeActivity(activity, library(), ENGINES);
    expect(usedResourceIds({ ...frozen, engine: { id: 'future', version: '1.0.0' } }, ENGINES)).toEqual(['rocket', 'planet', 'space-scene', 'fox']);
    expect(usedResourceIds({ ...frozen, config: {} }, ENGINES)).toHaveLength(4);
  });
});

describe('freezeActivity', () => {
  const activity = create();
  const frozen = freezeActivity(activity, library(), ENGINES);
  const ids = (one: Activity) => one.snapshots.map((snapshot) => snapshot.id);

  it('copies every used resource', () => {
    expect(ids(frozen)).toEqual(['cow', 'hen', 'farm-scene']);
    expect(frozen.snapshots[0]).toEqual(pick('cow')[0]);
    expect(frozen.snapshots[0]).not.toBe(pick('cow')[0]);
    expect(activity.snapshots).toEqual([]);
    expect(zActivity.parse(frozen)).toEqual(frozen);
  });
  it('keeps the copy of a resource that the library lost, and takes the newer one of the others', () => {
    const later = library([{ ...pick('hen')[0], version: 5 }]);
    const again = freezeActivity(frozen, later, ENGINES);
    expect(ids(again)).toEqual(['cow', 'hen', 'farm-scene']);
    expect(again.snapshots.map((snapshot) => snapshot.version)).toEqual([1, 5, 1]);
  });
  it('drops copies that are no longer used, and leaves out what nobody has', () => {
    expect(ids(freezeActivity({ ...frozen, config: { objects: ['hen', 'unicorn'] } }, library(), ENGINES))).toEqual(['hen', 'farm-scene']);
  });
  it('keeps everything when the engine is unknown', () => {
    expect(ids(freezeActivity({ ...frozen, engine: { id: 'future', version: '1.0.0' } }, library([]), ENGINES))).toEqual(['cow', 'hen', 'farm-scene']);
  });
});

describe('activityFiles', () => {
  it('lists every file once', () => {
    const [cow, voice, cover] = ['c', 'd', 'e'].map(fileRef);
    const snapshots = [{ ...pick('cow')[0], image: cow, audio: { fr: voice } }, { ...pick('hen')[0], image: cow }];
    expect(activityFiles({ ...create(), snapshots, voice: { en: voice }, thumbnail: cover })).toEqual([voice, cover, cow]);
    expect(activityFiles(create())).toEqual([]);
  });
});

describe('duplicateActivity', () => {
  const original: Activity = { ...create(), version: 4, worldId: 'number-kingdom', order: 3, mastery: true, isNew: true, origin: 'zero1', skills: ['count'] };
  it('makes an independent copy that belongs to the teacher', () => {
    const copy = duplicateActivity(original, { id: 'act_2', now: '2026-06-01T00:00:00.000Z' });
    expect(copy).toMatchObject({
      id: 'act_2',
      version: 1,
      origin: 'teacher',
      worldId: null,
      order: 0,
      mastery: false,
      isNew: false,
      skills: ['count'],
      basedOn: { id: 'act_1', version: 4 },
      createdAt: '2026-06-01T00:00:00.000Z',
    });
    expect(copy.title).toEqual({ en: 'Counting: Farm animals (copy)', fr: 'Compter\u00A0: Animaux de la ferme (copie)', ar: 'العَدّ: حَيَواناتُ المَزْرَعَة (نُسْخَة)' });
    (copy.config.objects as string[]).push('tiger');
    expect(original.config.objects).toEqual(['cow', 'hen']);
    expect(zActivity.parse(copy)).toEqual(copy);
  });
  it('counts copies instead of stacking the word', () => {
    const second = duplicateActivity(duplicateActivity(original));
    expect(second.title.en).toBe('Counting: Farm animals (copy 2)');
    expect(duplicateActivity(second).title.fr).toBe('Compter\u00A0: Animaux de la ferme (copie 3)');
  });
  it('gives a new id by itself', () => {
    expect(duplicateActivity(original).id).toMatch(/^act_\w{14}$/);
  });
});

it('the small library itself is valid', () => {
  expect(new Set(RESOURCES.map((one) => one.id)).size).toBe(RESOURCES.length);
});
