import { describe, expect, it } from 'vitest';
import { AVATAR_ACCESSORIES, REWARD_ART_IDS } from '@zero1/art';
import type { Reward } from '@zero1/core';
import { thingOf } from './things.ts';

const reward = (type: Reward['type'], extra: Partial<Reward> = {}) => ({ id: 'one', type, art: null, image: null, ...extra }) as Reward;

describe('what a present is in the room', () => {
  it('knows the measures of every drawing that can stand in it', () => {
    const elsewhere = (id: string) => /^(badge|trophy|wallpaper)-/.test(id) || (AVATAR_ACCESSORIES as readonly string[]).includes(id);
    const unknown = thingOf(reward('furniture'))!.box;
    for (const art of REWARD_ART_IDS.filter((id) => !elsewhere(id))) expect(thingOf(reward('furniture', { art }))!.box, art).not.toEqual(unknown);
  });

  it('knows where everything that stands touches the floor', () => {
    const pictures = [{}, { image: { width: 800, height: 400 } as Reward['image'] }, ...REWARD_ART_IDS.map((art) => ({ art }))];
    for (const extra of pictures) {
      const { kind, box, foot } = thingOf(reward('furniture', extra))!;
      if (kind !== 'floor') expect(foot).toBeUndefined();
      else {
        expect(foot![0], JSON.stringify(extra)).toBeGreaterThanOrEqual(box[0]);
        expect(foot![1], JSON.stringify(extra)).toBeLessThanOrEqual(box[2]);
        expect(foot![1] - foot![0]).toBeGreaterThan(100);
      }
    }
  });

  it('fits a picture that somebody uploaded into the usual size, with its own shape', () => {
    const wide = thingOf(reward('pet', { image: { width: 800, height: 400 } as Reward['image'] }))!;
    const [left, top, right, bottom] = wide.box;
    expect((right - left) / (bottom - top)).toBeCloseTo(2);
    expect(bottom).toBe(484);
    expect(wide.width).toBe(190);
  });

  it('leaves out what does not stand in rooms', () => {
    for (const type of ['badge', 'trophy', 'wallpaper', 'accessory'] as const) expect(thingOf(reward(type))).toBeNull();
  });
});
