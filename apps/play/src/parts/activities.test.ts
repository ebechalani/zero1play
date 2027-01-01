// How children move through worlds, lessons and packs.
import { describe, expect, it } from 'vitest';
import { activity, lesson } from '@zero1/core/content/test-kit.ts';
import type { Activity, Attempt, Library, Mission, Sequence } from '@zero1/core';
import { activityAfter, CLASSROOM, lessonActivities, madeHere, packActivities, pathOf, worldActivities } from './activities.ts';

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

describe('what somebody has made here', () => {
  const NOON = Date.parse('2026-06-30T12:00:00Z');
  const day = (ago: number) => new Date(NOON - ago * 86_400_000).toISOString();
  const own = (id: string, ago: number, changes: Partial<Activity> = {}) => inFarm(id, 0, { worldId: null, origin: 'teacher', updatedAt: day(ago), ...changes });
  const plan = (id: string, ago: number, games: string[]): Sequence => ({ ...lesson(id, games), updatedAt: day(ago) });
  const shelves = {
    activities: [own('unfinished', 0, { status: 'draft' }), own('fresh', 1), own('last-month', 40)],
    lessons: [plan('monday', 2, ['fresh', 'last-month']), plan('nothing-left', 0, ['deleted'])],
    stories: [{ id: 'rocket', title: {}, status: 'published', updatedAt: day(3) } as Mission],
  };
  const classroom = {
    library: app.library,
    workshop: {
      getState: () => shelves,
      activity: (id: string) => shelves.activities.find((one) => one.id === id),
      lesson: (id: string) => shelves.lessons.find((one) => one.id === id),
    },
  } as unknown as Parameters<typeof madeHere>[0];
  const made = (attempts: Attempt[] = [], stories: string[] = []) => madeHere(classroom, attempts, stories, NOON).map(({ kind, id, isNew }) => `${kind} ${id}${isNew ? ' new' : ''}`);

  it('has the newest first, and is new for four weeks', () => {
    expect(made()).toEqual(['game fresh new', 'lesson monday new', 'story rocket new', 'game last-month']);
  });

  it('is not new any more for a child who has come to its end', () => {
    expect(made([played('fresh', 0, false)])[0]).toBe('game fresh new');
    expect(made([played('fresh', 1)], ['rocket'])).toEqual(['game fresh', 'lesson monday new', 'story rocket', 'game last-month']);
    expect(made([played('fresh', 1), played('last-month', 3)])).toContain('lesson monday');
  });

  it('goes on with the next one, from the map and from the list of all games', () => {
    const next = (id: string, from: string) => activityAfter(classroom, classroom.workshop.activity(id)!, from, 'en', [played(id, 3)])?.id;
    for (const from of ['/worlds', '/worlds/my-classroom', '/browse?world=my-classroom&at=fresh', '/browse?part=my-classroom&at=fresh']) expect(next('fresh', from), from).toBe('last-month');
    expect(next('last-month', '/worlds')).toBe('fresh');
  });

  it('goes on in the classroom after a game from a file, which still names the island it once stood on', () => {
    const before = shelves.activities;
    shelves.activities = before.map((one) => (one.id === 'fresh' ? { ...one, worldId: 'farm' } : one));
    const next = (from: string) => activityAfter(classroom, classroom.workshop.activity('fresh')!, from, 'en', [played('fresh', 3)])?.id;
    for (const from of ['/worlds', '/worlds/my-classroom', '/browse?world=my-classroom&at=fresh', '/browse?part=my-classroom&at=fresh']) expect(next(from), from).toBe('last-month');
    shelves.activities = before;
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
