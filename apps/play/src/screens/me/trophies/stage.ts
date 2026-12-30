import type { Profile } from '@zero1/core';
import type { RewardState } from '../room/useRewards.ts';

export const isTrophy = ({ reward }: RewardState): boolean => reward.type === 'trophy' || reward.type === 'badge';

/** What stands on the stage at first: whatever was won last. Before the first one, the one that is nearest. */
export function firstOnStage(trophies: readonly RewardState[], rewards: Profile['rewards']): RewardState | undefined {
  const wonAt = new Map(rewards.map(({ id, earnedAt }) => [id, earnedAt]));
  const won = trophies.filter(({ earned }) => earned);
  if (won.length > 0) return won.reduce((last, next) => ((wonAt.get(next.reward.id) ?? '') >= (wonAt.get(last.reward.id) ?? '') ? next : last));
  return trophies.reduce<RewardState | undefined>((near, next) => (!near || next.have / next.need > near.have / near.need ? next : near), undefined);
}
