import { describe, expect, it } from 'vitest';
import type { EngineLogic, Idea } from '../engine.ts';
import { zActivity, zSequence, type Resource } from '../schema/index.ts';
import { CATALOG, counting, ENGINES, memory, NOW, pick, resource, sorting } from './fixtures.ts';
import { ideasToActivities, ideasToSequence, learningStage, type IdeaContext } from './lesson.ts';
import { runMagic } from './magic.ts';
import type { EngineRegistry } from './registry.ts';

const magic = (resources: Resource[], engines: EngineRegistry = ENGINES, catalog = CATALOG) => runMagic({ resources, catalog, engines, lang: 'en' });
const titles = (ideas: Idea[]) => ideas.map((idea) => idea.title.en);
/** An engine that only has these ideas. */
const having = (base: EngineLogic, ideas: Partial<Idea>[]): EngineLogic => ({
  ...base,
  suggest: () => ({ missing: [], ideas: ideas.map((idea, index) => ({ id: `i${index}`, templateId: 't', engineId: base.id, title: { en: `Idea ${index}` }, reason: {}, config: { items: ['cow'] }, score: 0.5, ...idea })) }),
});

describe('runMagic', () => {
  it('ranks ideas of all engines, with different games near the top', () => {
    expect(titles(magic(pick('cow', 'hen', 'horse', 'tiger')).ideas)).toEqual([
      'Sort by habitat',
      'Count: Cow',
      'Find the pairs',
      'Count: Hen',
      'Count: Horse',
      'Count: Tiger',
    ]);
  });
  it('has no ideas for no pictures', () => {
    expect(magic([])).toEqual({ ideas: [], missing: [], failed: [] });
  });
  it('makes nothing out of a background, which is only scenery', () => {
    expect(magic(pick('farm-scene'))).toEqual({ ideas: [], missing: [], failed: [] });
    expect(magic(pick('cow', 'farm-scene')).ideas).toEqual(magic(pick('cow')).ideas);
  });
  it('keeps the better one of two ideas that ask the same with nearly the same pictures', () => {
    const items = ['cow', 'hen', 'horse', 'tiger'];
    const twins = having(memory, [{ config: { items: items.slice(1) }, score: 0.4 }, { config: { items }, score: 0.6 }, { config: { items: ['apple', 'banana'] }, score: 0.3 }]);
    expect(titles(magic(pick('cow'), { memory: twins }).ideas)).toEqual(['Idea 1', 'Idea 2']);
  });
  it('tells activities apart that ask something else about the same pictures', () => {
    const items = ['cow', 'hen'];
    const questions = having(sorting, [{ config: { attributeId: 'habitat', items } }, { config: { attributeId: 'color', items } }]);
    expect(magic(pick('cow'), { sorting: questions }).ideas).toHaveLength(2);
  });
  it('lists a title once per game, and gives every idea its own id', () => {
    const one = having(memory, [{ id: 'x', title: { en: 'Same' }, score: 0.9 }, { id: 'y', title: { en: 'same ' }, config: { items: ['hen', 'tiger'] } }]);
    const two = having(sorting, [{ id: 'x', title: { en: 'Same' }, config: { attributeId: 'color', items: [] } }]);
    const { ideas } = magic(pick('cow'), { one, two });
    expect(ideas.map((idea) => [idea.engineId, idea.title.en])).toEqual([['memory', 'Same'], ['sorting', 'Same']]);
    expect(new Set(ideas.map((idea) => idea.id)).size).toBe(2);
  });
  it('offers nothing that is switched off or could not be made', () => {
    const catalog = { ...CATALOG, templates: CATALOG.templates.map((one) => ({ ...one, enabled: one.id !== 'count-things' })) };
    expect(titles(magic(pick('cow', 'hen'), ENGINES, catalog).ideas).some((title) => title?.startsWith('Count'))).toBe(false);
    expect(magic(pick('cow'), { memory: having(memory, [{ config: { items: 'cow' } }]) }).ideas).toEqual([]);
  });
  it('survives an engine that fails, and says which one', () => {
    const broken: EngineLogic = { ...memory, suggest: () => { throw new Error('bug'); } };
    const result = magic(pick('cow'), { memory: broken, counting });
    expect(result.failed).toEqual(['memory']);
    expect(result.ideas).toHaveLength(1);
  });

  it('merges what is missing by picture, with everything it would unlock', () => {
    const drone = resource('drone', 'Drone', 'Drone', '', 'vehicles');
    const { missing } = magic([...pick('cow', 'hen', 'apple', 'cherry'), drone]);
    expect(missing[0]).toEqual({
      resourceId: 'drone',
      gaps: [
        { field: { kind: 'attribute', attributeId: 'habitat' }, unlocks: [{ en: 'Sort by habitat' }] },
        { field: { kind: 'attribute', attributeId: 'color' }, unlocks: [{ en: 'Sort by color' }] },
        { field: { kind: 'name', lang: 'ar' }, unlocks: ['Count in Arabic', 'Memory in Arabic'].map((text) => ({ en: text, fr: text, ar: text })) },
      ],
    });
    expect(missing.map((one) => one.resourceId)).toEqual(['drone', 'cow', 'hen', 'apple', 'cherry']);
  });
  it("puts a missing name in the teacher's own language first", () => {
    const drone = resource('drone', 'Drone', 'Drone', '', 'vehicles');
    const { missing } = runMagic({ resources: [...pick('cow', 'hen'), drone], catalog: CATALOG, engines: ENGINES, lang: 'ar' });
    expect(missing[0].gaps[0].field).toEqual({ kind: 'name', lang: 'ar' });
  });
  it('does not ask for facts that the catalogue cannot describe, or about other pictures', () => {
    const nosy: EngineLogic = {
      ...memory,
      suggest: () => ({
        ideas: [],
        missing: [
          { resourceId: 'cow', field: { kind: 'attribute', attributeId: 'smell' }, unlocks: { en: 'Smell' } },
          { resourceId: 'tiger', field: { kind: 'name', lang: 'ar' }, unlocks: { en: 'Names' } },
        ],
      }),
    };
    expect(magic(pick('cow'), { memory: nosy }).missing).toEqual([]);
  });
});

describe('from ideas to a lesson', () => {
  const resources = pick('cow', 'hen', 'horse', 'tiger', 'farm-scene');
  let ids = 0;
  const context: IdeaContext = { resources, catalog: CATALOG, engines: ENGINES, lang: 'en', now: NOW, makeId: (prefix) => `${prefix}_${ids++}` };
  const { ideas } = magic(resources);

  it('makes valid activities that keep the title and the pictures of the idea', () => {
    const activities = ideasToActivities(ideas, context);
    expect(activities).toHaveLength(ideas.length);
    for (const activity of activities) expect(zActivity.parse(activity)).toEqual(activity);
    expect(activities[0]).toMatchObject({ title: { en: 'Sort by habitat' }, templateId: 'sort-by', scene: { themeId: 'farm' } });
    expect(activities[1].config.objects).toEqual(['cow']);
  });
  it('skips ideas of engines that this app does not have', () => {
    for (const engineId of ['robot-grid', 'constructor'] as Idea['engineId'][]) {
      expect(ideasToActivities([{ ...ideas[0], engineId }], context), engineId).toEqual([]);
    }
  });
  it('orders a lesson from recognising to producing, the better idea first', () => {
    const { sequence, activities } = ideasToSequence(ideas, context);
    expect(activities.map((activity) => activity.title.en)).toEqual(['Find the pairs', 'Sort by habitat', 'Count: Cow', 'Count: Hen', 'Count: Horse', 'Count: Tiger']);
    expect(sequence.steps.map((step) => step.activityId)).toEqual(activities.map((activity) => activity.id));
    expect(sequence).toMatchObject({ title: { en: 'Lesson: Animals', fr: 'Leçon\u00A0: Animaux', ar: 'دَرْس: حَيَوانات' }, color: '#111111', ageRange: [3, 12] });
    expect(zSequence.parse(sequence)).toEqual(sequence);
  });
  it('has a title also for a mixed bag, or the one the teacher gives it', () => {
    const mixed = { ...context, resources: pick('cow', 'apple', 'car', 'rocket') };
    expect(ideasToSequence([], mixed).sequence).toMatchObject({ title: { en: 'My lesson' }, steps: [], ageRange: [3, 8] });
    expect(ideasToSequence([], { ...mixed, title: { en: 'Monday' } }).sequence.title).toEqual({ en: 'Monday' });
  });
  it('knows a place for every engine, also for unknown ones', () => {
    expect(['listen-select', 'memory', 'sorting', 'counting', 'match-words', 'toString'].map(learningStage)).toEqual(['discover', 'match', 'sort', 'count', 'write', 'sort']);
  });
});
