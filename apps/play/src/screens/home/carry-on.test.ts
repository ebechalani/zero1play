import { describe, expect, it } from 'vitest';
import type { Activity, Attempt, SavedSession } from '@zero1/core';
import { asGame, type Made } from '../../parts/activities.ts';
import { chooseCarryOn } from './carry-on.ts';

const activity = (id: string, worldId: string | null = null) => ({ id, worldId, status: 'published' }) as Activity;
const session = (activityId: string, updatedAt: string) => ({ activityId, updatedAt }) as SavedSession;
const played = (...worldIds: (string | null)[]) => worldIds.map((worldId) => ({ worldId }) as Attempt);
const made = (id: string, isNew = true): Made => ({ ...asGame(activity(id)), isNew });

const library = new Map([activity('count', 'numbers'), activity('letters', 'words'), activity('own')].map((one) => [one.id, one]));
const NEXT: Record<string, Activity | undefined> = { numbers: activity('add', 'numbers'), words: activity('rhyme', 'words'), art: undefined };
const facts = { sessions: [], attempts: [], made: [], worlds: ['numbers', 'words', 'art'], activity: (id: string) => library.get(id), nextIn: (worldId: string) => NEXT[worldId] };

describe('chooseCarryOn', () => {
  it('offers nothing to a child who plays for the first time', () => {
    expect(chooseCarryOn(facts)).toBeNull();
  });

  it('prefers the game that was left last', () => {
    const sessions = [session('letters', '2026-03-01T10:00:00Z'), session('count', '2026-03-02T10:00:00Z')];
    expect(chooseCarryOn({ ...facts, sessions, attempts: played('words') })).toMatchObject({ why: 'game', what: { id: 'count' }, from: '/worlds/numbers' });
  });

  it('skips a game that is no longer there, and leads home from one without a world', () => {
    const sessions = [session('deleted', '2026-03-03T10:00:00Z'), session('own', '2026-03-02T10:00:00Z')];
    expect(chooseCarryOn({ ...facts, sessions })).toEqual({ why: 'game', what: asGame(library.get('own')!), from: undefined });
  });

  it('skips a game that its teacher does not show to children any more', () => {
    const sessions = [session('own', '2026-03-03T10:00:00Z'), session('count', '2026-03-02T10:00:00Z')];
    for (const status of ['hidden', 'draft'] as const) {
      const find = (id: string) => (id === 'own' ? { ...activity('own'), status } : library.get(id));
      expect(chooseCarryOn({ ...facts, sessions, activity: find })).toMatchObject({ why: 'game', what: { id: 'count' } });
    }
  });

  it('goes on in the world where the child played last', () => {
    expect(chooseCarryOn({ ...facts, attempts: played('numbers', 'words', null) })).toMatchObject({ why: 'path', what: { id: 'rhyme' }, from: '/worlds/words' });
  });

  it('moves on to another world when a path is finished', () => {
    expect(chooseCarryOn({ ...facts, attempts: played('art') })).toMatchObject({ why: 'path', what: { id: 'add' } });
    expect(chooseCarryOn({ ...facts, attempts: played('art'), nextIn: () => undefined })).toBeNull();
  });

  it('offers what is new in the classroom before everything else, also to a child who plays for the first time', () => {
    const fresh = [made('seen', false), made('own'), made('older')];
    expect(chooseCarryOn({ ...facts, made: fresh })).toMatchObject({ why: 'made', what: { id: 'own' }, from: '/worlds/my-classroom' });
    const sessions = [session('count', '2026-03-02T10:00:00Z')];
    expect(chooseCarryOn({ ...facts, made: fresh, sessions, attempts: played('numbers') })).toMatchObject({ why: 'made', what: { id: 'own' } });
    // One of them was left in the middle, and it is not the newest.
    const begun = [...sessions, session('own', '2026-03-01T10:00:00Z')];
    expect(chooseCarryOn({ ...facts, made: [made('newest'), made('own')], sessions: begun })).toMatchObject({ why: 'game', what: { id: 'own' }, from: '/worlds/my-classroom' });
    // Nothing of it is new any more.
    expect(chooseCarryOn({ ...facts, made: [made('own', false)], sessions })).toMatchObject({ why: 'game', what: { id: 'count' } });
  });

  it('leads back to the classroom from every game that stands there, also from an old one that names another world', () => {
    // It came in a file, and its maker had it in the world of numbers.
    const sessions = [session('count', '2026-03-02T10:00:00Z')];
    expect(chooseCarryOn({ ...facts, made: [made('count', false)], sessions })).toMatchObject({ why: 'game', what: { id: 'count' }, from: '/worlds/my-classroom' });
  });
});
