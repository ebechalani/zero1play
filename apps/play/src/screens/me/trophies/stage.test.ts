import { expect, it } from 'vitest';
import { zReward } from '@zero1/core';
import type { RewardState } from '../room/useRewards.ts';
import { firstOnStage, isTrophy } from './stage.ts';

const one = (id: string, have: number, need: number, type = 'badge'): RewardState => ({
  reward: zReward.parse({ id, type, name: {}, description: {}, rule: { kind: 'stars', count: need } }),
  earned: have >= need,
  have,
  need,
});
const won = (id: string, day: string) => ({ id, earnedAt: `2026-03-${day}T09:00:00.000Z`, seen: true });

it('knows cups and badges from things for the room', () => {
  expect(['trophy', 'badge', 'accessory', 'wallpaper'].map((type) => isTrophy(one('x', 1, 1, type)))).toEqual([true, true, false, false]);
});

it('begins with whatever was won last', () => {
  const trophies = [one('a', 1, 1), one('b', 1, 1), one('c', 0, 1)];
  expect(firstOnStage(trophies, [won('b', '09'), won('a', '02')])?.reward.id).toBe('b');
  // Two at the same moment: the later one in the cabinet is the greater one.
  expect(firstOnStage(trophies, [won('b', '02'), won('a', '02')])?.reward.id).toBe('b');
});

it('begins with the nearest one while nothing is won, and with nothing in an empty cabinet', () => {
  expect(firstOnStage([one('far', 1, 9), one('near', 2, 3), one('new', 0, 1)], [])?.reward.id).toBe('near');
  expect(firstOnStage([], [])).toBeUndefined();
});
