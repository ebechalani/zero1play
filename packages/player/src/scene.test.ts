import { describe, expect, it } from 'vitest';
import { EMPTY_CATALOG, zResource, type Resource } from '@zero1/core';
import { sceneFor } from './scene.ts';

const time = '2026-01-01T00:00:00.000Z';
const character = (id: string): Resource => zResource.parse({ id, version: 1, kind: 'character', name: { en: id }, category: 'characters', createdAt: time, updatedAt: time });
const known = new Map(['zero', 'one', 'fox'].map((id) => [id, character(id)]));
const library = { catalog: EMPTY_CATALOG, resource: (id: string) => known.get(id) };
const scene = { backgroundId: null, characterId: null, themeId: null, music: null };
const activity = (characterId: string | null) => ({ worldId: null, scene: { ...scene, characterId } });

describe('sceneFor', () => {
  it('lets the companion explain and the other mascot act', () => {
    expect(sceneFor(activity(null), library, 'zero')).toMatchObject({ characterId: 'zero', friendId: 'one' });
    expect(sceneFor(activity(null), library, 'one')).toMatchObject({ characterId: 'one', friendId: 'zero' });
    expect(sceneFor(activity(null), library, 'fox')).toMatchObject({ characterId: 'fox', friendId: 'zero' });
  });
  it('gives the companion a part when the activity brings its own character', () => {
    expect(sceneFor(activity('fox'), library, 'one')).toMatchObject({ characterId: 'fox', friendId: 'one' });
    expect(sceneFor(activity('one'), library, 'zero')).toMatchObject({ characterId: 'one', friendId: 'zero' });
  });
  it('falls back to the companion when the character is not on this device', () => {
    expect(sceneFor(activity('nobody'), library, 'zero').characterId).toBe('zero');
  });
});
