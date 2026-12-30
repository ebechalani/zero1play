// The drawings that ship with the app, by the kind of reward they are made for.
import { AVATAR_ACCESSORIES, REWARD_ART_IDS } from '@zero1/art';
import type { Reward } from '@zero1/core';

export type RewardType = Reward['type'];

/** The first word of their names. What has none of these is furniture. */
const WORDS: Partial<Record<string, RewardType>> = {
  badge: 'badge',
  trophy: 'trophy',
  plant: 'plant',
  tree: 'plant',
  pet: 'pet',
  deco: 'decoration',
  invention: 'invention',
  wallpaper: 'wallpaper',
};
const typeOf = (art: string): RewardType => ((AVATAR_ACCESSORIES as readonly string[]).includes(art) ? 'accessory' : (WORDS[art.split('-')[0]] ?? 'furniture'));

export const drawingsFor = (type: RewardType): string[] => REWARD_ART_IDS.filter((art) => typeOf(art) === type);

/** Clothes are drawn to fit the head of every animal. An uploaded picture cannot be worn. */
export const canBeOwn = (type: RewardType) => type !== 'accessory';

type Look = Pick<Reward, 'type' | 'art' | 'image'>;

/** Another kind of reward. It gets a drawing that fits, if possible one that no other reward has, and keeps an own picture. */
export function changeType(look: Look, type: RewardType, others: readonly Look[]): Look {
  const fitting = drawingsFor(type);
  const taken = new Set(others.filter(({ image }) => !image).map(({ art }) => art));
  const art = fitting.includes(look.art ?? '') ? look.art : (fitting.find((id) => !taken.has(id)) ?? fitting[0]);
  return { type, art, image: canBeOwn(type) ? look.image : null };
}

/** Another reward with the same picture, which children could take for this one. */
export const twinOf = <T extends Look & { id: string }>(reward: Look & { id: string }, all: readonly T[]): T | undefined =>
  all.find(({ id, art, image }) => id !== reward.id && (reward.image ? image?.hash === reward.image.hash : !image && art === reward.art));
