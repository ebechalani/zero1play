import { describe, expect, it } from 'vitest';
import type { Activity, Attempt, SavedSession } from '@zero1/core';
import { chooseCarryOn } from './carry-on.ts';

const activity = (id: string, worldId: string | null = null) => ({ id, worldId }) as Activity;
const session = (activityId: string, updatedAt: string) => ({ activityId, updatedAt }) as SavedSession;
const played = (...worldIds: (string | null)[]) => worldIds.map((worldId) => ({ worldId }) as Attempt);

const library = new Map([activity('count', 'numbers'), activity('letters', 'words'), activity('own')].map((one) => [one.id, one]));
const NEXT: Record<string, Activity | undefined> = { numbers: activity('add', 'numbers'), words: activity('rhyme', 'words'), art: undefined };
const facts = { sessions: [], attempts: [], worlds: ['numbers', 'words', 'art'], activity: (id: string) => library.get(id), nextIn: (worldId: string) => NEXT[worldId] };

describe('chooseCarryOn', () => {
  it('offers nothing to a child who plays for the first time', () => {
    expect(chooseCarryOn(facts)).toBeNull();
  });

  it('prefers the game that was left last', () => {
    const sessions = [session('letters', '2026-03-01T10:00:00Z'), session('count', '2026-03-02T10:00:00Z')];
    expect(chooseCarryOn({ ...facts, sessions, attempts: played('words') })).toMatchObject({ kind: 'game', activity: { id: 'count' }, from: '/worlds/numbers' });
  });

  it('skips a game that is no longer there, and leads home from one without a world', () => {
    const sessions = [session('deleted', '2026-03-03T10:00:00Z'), session('own', '2026-03-02T10:00:00Z')];
    expect(chooseCarryOn({ ...facts, sessions })).toEqual({ kind: 'game', activity: library.get('own'), from: undefined });
  });

  it('goes on in the world where the child played last', () => {
    expect(chooseCarryOn({ ...facts, attempts: played('numbers', 'words', null) })).toMatchObject({ kind: 'path', activity: { id: 'rhyme' }, from: '/worlds/words' });
  });

  it('moves on to another world when a path is finished', () => {
    expect(chooseCarryOn({ ...facts, attempts: played('art') })).toMatchObject({ kind: 'path', activity: { id: 'add' } });
    expect(chooseCarryOn({ ...facts, attempts: played('art'), nextIn: () => undefined })).toBeNull();
  });
});
