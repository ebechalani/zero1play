// How children move through worlds, lessons and packs.
import { describe, expect, it } from 'vitest';
import { activity, lesson } from '@zero1/core/content/test-kit.ts';
import type { Activity, Attempt, Library } from '@zero1/core';
import { activityAfter, CLASSROOM, lessonActivities, packActivities, pathOf, worldActivities } from './activities.ts';

const inFarm = (id: string, order: number, changes: Partial<Activity> = {}) =>
  activity(id, [], { worldId: 'farm', order, languages: ['en', 'fr', 'ar'], status: 'published', ...changes });
const FARM = [inFarm('b', 2, { isNew: true }), inFarm('final', 0, { mastery: true }), inFarm('a', 1), inFarm('english', 3, { languages: ['en'] })];
const OWN = [inFarm('mine', 0, { worldId: null, origin: 'teacher' }), inFarm('secret', 0, { status: 'hidden' }), inFarm('unfinished', 0, { status: 'draft' })];

const app = {
  library: {
    catalog: { worlds: [{ id: 'farm', order: 1 }, { id: 'space', order: 2 }] },
    activities: () => [...FARM, inFarm('elsewhere', 0, { worldId: 'space', isNew: true }), inFarm('off', 0, { status: 'hidden', isNew: true })],
    activity: (id: string) => FARM.find((entry) => entry.id === id),
    sequences: () => [lesson('of-zero1', ['a', 'b'])],
    packsOf: (id: string) => (id === 'elsewhere' ? ['space'] : ['zero1-core', 'farm-pack']),
  },
  workshop: {
    getState: () => ({ activities: OWN }),
    activity: (id: string) => OWN.find((entry) => entry.id === id),
    lesson: (id: string) => (id === 'monday' ? lesson('monday', ['mine', 'deleted', 'a']) : undefined),
  },
} as unknown as Parameters<typeof worldActivities>[0];
const ids = (list: Activity[]) => list.map(({ id }) => id);
const played = (activityId: string, stars: number, completed = true) => ({ activityId, stars, completed }) as Attempt;

describe('a world', () => {
  it('shows what can be played in the language, with the big challenge at the end', () => {
    expect(ids(worldActivities(app, 'farm', 'en'))).toEqual(['a', 'b', 'english', 'final']);
    expect(ids(worldActivities(app, 'farm', 'ar'))).toEqual(['a', 'b', 'final']);
  });

  it('shows in My Classroom only what the teacher shows to children', () => {
    expect(ids(worldActivities(app, CLASSROOM, 'en'))).toEqual(['mine']);
  });

  it('knows the next stop, and keeps the best stars', () => {
    const states = (attempts: Attempt[]) => pathOf(worldActivities(app, 'farm', 'en'), attempts).map(({ state, stars }) => `${state} ${stars}`);
    expect(states([])).toEqual(['next 0', 'later 0', 'later 0', 'later 0']);
    expect(states([played('a', 3), played('a', 1)])).toEqual(['done 3', 'next 0', 'later 0', 'later 0']);
    // Leaving in the middle does not count, and a gap stays the next stop.
    expect(states([played('a', 0, false), played('b', 2)])).toEqual(['next 0', 'done 2', 'later 0', 'later 0']);
  });

  it('calls a game new until it was played to its end', () => {
    const newOnes = (attempts: Attempt[]) => pathOf(worldActivities(app, 'farm', 'en'), attempts).flatMap(({ activity, isNew }) => (isNew ? [activity.id] : []));
    expect(newOnes([])).toEqual(['b']);
    expect(newOnes([played('b', 0, false)])).toEqual(['b']);
    expect(newOnes([played('b', 1)])).toEqual([]);
  });

  it('goes on with a game for the age of the child', () => {
    const path = [inFarm('small', 0, { ageRange: [3, 5] }), inFarm('middle', 1, { ageRange: [5, 9] }), inFarm('big', 2, { ageRange: [8, 12] })];
    const next = (age: number | null, attempts: Attempt[] = []) => pathOf(path, attempts, age).find(({ state }) => state === 'next')?.activity.id;
    expect([null, 4, 7, 10].map((age) => next(age))).toEqual(['small', 'small', 'middle', 'big']);
    // Everything for this age is done, so the way leads to what is still open.
    expect(next(10, [played('big', 2)])).toBe('small');
    expect(next(10, ['small', 'middle', 'big'].map((id) => played(id, 1)))).toBeUndefined();
  });
});

describe('what comes after a game', () => {
  const after = (id: string, from: string | null, attempts: Attempt[] = [played(id, 3)]) => activityAfter(app, app.library.activity(id) ?? app.workshop.activity(id)!, from, 'en', attempts)?.id;
  it('depends on where the child came from', () => {
    expect(after('a', '/worlds/farm')).toBe('b');
    expect(after('mine', '/lesson/monday')).toBe('a');
    expect(after('a', '/lesson/monday?step=2')).toBeUndefined();
    expect(after('a', '/packs/farm-pack')).toBe('b');
    expect(after('a', '/browse?pack=farm-pack&at=a')).toBe('b');
    expect(after('a', '/browse?pack=space&at=a')).toBeUndefined();
    expect(after('b', '/browse?new=1&at=b')).toBe('elsewhere');
    // From anywhere else it is the world of the game.
    expect(after('a', null)).toBe('b');
    expect(after('mine', null)).toBeUndefined();
  });

  it('leads from the end of an island to what was not played there yet', () => {
    expect(after('final', '/worlds/farm')).toBe('a');
    expect(after('final', '/worlds/farm', [played('final', 3), played('a', 1), played('b', 0, false)])).toBe('b');
    const everything = ['a', 'b', 'english', 'final'].map((id) => played(id, 2));
    expect(after('final', '/worlds/farm', everything)).toBeUndefined();
    expect(after('b', '/worlds/farm', everything)).toBe('english');
  });
});

describe('lists', () => {
  it('leave out games of a lesson that are gone', () => {
    expect(ids(lessonActivities(app, 'monday'))).toEqual(['mine', 'a']);
    expect(ids(lessonActivities(app, 'of-zero1'))).toEqual(['a', 'b']);
    expect(lessonActivities(app, 'nothing')).toEqual([]);
  });

  it('show what a pack brings in the language', () => {
    expect(ids(packActivities(app.library as unknown as Library, 'farm-pack', 'fr'))).not.toContain('english');
    expect(ids(packActivities(app.library as unknown as Library, 'space', 'en'))).toEqual(['elsewhere']);
  });
});
