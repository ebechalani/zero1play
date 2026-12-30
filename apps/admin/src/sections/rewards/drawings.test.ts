import { describe, expect, it } from 'vitest';
import { REWARD_ART_IDS } from '@zero1/art';
import { CATALOG } from '@zero1/content';
import { REWARD_TYPES, type FileRef } from '@zero1/core';
import { changeType, drawingsFor, twinOf } from './drawings.ts';

const photo = { hash: 'a'.repeat(64), mime: 'image/png', bytes: 10 } as FileRef;

describe('the drawings of the app', () => {
  it('are offered for the kind that they are used for', () => {
    for (const { type, art } of CATALOG.rewards) expect(drawingsFor(type), art ?? '').toContain(art);
    expect(REWARD_TYPES.flatMap(drawingsFor).sort()).toEqual([...REWARD_ART_IDS].sort());
  });
});

describe('another kind of reward', () => {
  const cat = { type: 'pet', art: 'pet-cat', image: null } as const;
  it('gets a drawing that fits, and rather one that is still free', () => {
    const [first, second] = drawingsFor('trophy');
    expect(changeType(cat, 'trophy', [])).toEqual({ type: 'trophy', art: first, image: null });
    expect(changeType(cat, 'trophy', [{ type: 'trophy', art: first, image: null }]).art).toBe(second);
    expect(changeType(cat, 'trophy', drawingsFor('trophy').map((art) => ({ type: 'trophy', art, image: null }))).art).toBe(first);
  });
  it('keeps an own picture, except for clothes', () => {
    expect(changeType({ ...cat, image: photo }, 'plant', []).image).toBe(photo);
    expect(changeType({ ...cat, image: photo }, 'accessory', []).image).toBeNull();
  });
});

describe('two rewards that look the same', () => {
  const bed = { id: 'bed', type: 'furniture', art: 'bed', image: null } as const;
  const own = { ...bed, id: 'own', image: photo };
  it('are noticed', () => {
    expect(twinOf({ ...bed, id: 'other' }, [own, bed])).toBe(bed);
    expect(twinOf(bed, [bed, own])).toBeUndefined();
    expect(twinOf({ ...own, id: 'other', art: 'rug' }, [bed, own])).toBe(own);
  });
});
