import type { Activity, Attempt, Catalog, Profile, Reward, RewardRule } from '../schema/index.ts';
import { skillMastery } from './mastery.ts';
import { groupBy, inOrder, starCount } from './plays.ts';

/** What one child has done. Everything a reward can ask for is counted from this. */
export interface RewardFacts {
  profile: Pick<Profile, 'id' | 'rewards' | 'surprises'>;
  /** May contain plays of other children; they are told apart here. */
  attempts: readonly Attempt[];
  catalog: Pick<Catalog, 'rewards' | 'skills'>;
  /** Ids of finished missions. */
  missionsDone: readonly string[];
  /** Needed for `mastery` rules about the final activity of a world. Without it, mastered skills count. */
  activities?: readonly Activity[];
  /** Rewards that the activity or story the child has just finished gives as a present, whatever their rules say. */
  gifts?: readonly string[];
  /** No reward depends on the date. Accepted so callers can hand over the facts they already have. */
  now?: string;
}

export interface RewardProgress {
  /** Never more than `need`. */
  have: number;
  need: number;
  earned: boolean;
}

/**
 * Rewards that were just earned, in the order of the catalogue. There are no
 * streaks and no deadlines, and a reward the child already has is never looked at again.
 */
export function newRewards(facts: RewardFacts): Reward[] {
  const owned = new Set(facts.profile.rewards.map((reward) => reward.id));
  return facts.catalog.rewards
    .filter((reward) => reward.enabled && !owned.has(reward.id) && (facts.gifts?.includes(reward.id) || rewardProgress(reward, facts).earned))
    .sort((a, b) => a.order - b.order);
}

/** How far a child is on the way to a reward, for the "how to earn it" view. */
export function rewardProgress(reward: Pick<Reward, 'id' | 'rule'>, facts: RewardFacts): RewardProgress {
  const need = 'count' in reward.rule ? reward.rule.count : 1;
  // Kept even when the activities behind it were deleted or the rule was made harder.
  const owned = facts.profile.rewards.some((one) => one.id === reward.id);
  const have = owned ? need : Math.min(need, count(reward.rule, facts));
  return { have, need, earned: have >= need };
}

function count(rule: RewardRule, facts: RewardFacts): number {
  const plays = inOrder(facts.attempts.filter((play) => play.profileId === facts.profile.id));
  const finished = plays.filter((play) => play.completed);
  switch (rule.kind) {
    case 'welcome':
      return 1;
    case 'stars':
      return starCount(finished);
    case 'activities':
      return new Set(
        finished
          .filter((play) => (!rule.worldId || play.worldId === rule.worldId) && (!rule.engineId || play.engineId === rule.engineId))
          .map((play) => play.activityId),
      ).size;
    case 'worlds':
      return new Set(finished.map((play) => play.worldId).filter(Boolean)).size;
    case 'mastery':
      return countMastered(rule.worldId ?? null, plays, facts);
    case 'improvement':
      return countImprovements(finished);
    case 'perseverance':
      return finished.filter((play) => play.mistakes >= Math.max(2, play.questions * 0.3)).length;
    case 'surprises':
      return new Set(facts.profile.surprises).size;
    case 'mission':
      return Number(facts.missionsDone.includes(rule.missionId));
  }
}

/** Final activities passed with at least two stars. Worlds without a final activity count their mastered skills instead. */
function countMastered(worldId: string | null, plays: readonly Attempt[], { activities = [], catalog }: RewardFacts): number {
  const finals = activities.filter((activity) => activity.mastery && (!worldId || activity.worldId === worldId));
  if (finals.length > 0) return finals.filter((final) => plays.some((play) => play.activityId === final.id && play.completed && play.stars >= 2)).length;
  const skills = catalog.skills.filter((skill) => !worldId || skill.worldId === worldId);
  return skillMastery(plays, { skills }).filter((skill) => skill.state === 'mastered').length;
}

/** Plays that went better than the one before in the same activity, at the same level or a harder one. */
function countImprovements(finished: readonly Attempt[]): number {
  const isBetter = (play: Attempt, before: Attempt) =>
    play.difficulty >= before.difficulty &&
    (play.stars > before.stars ||
      (play.stars === before.stars && (play.difficulty > before.difficulty || play.accuracy > before.accuracy)));
  return [...groupBy(finished, (play) => play.activityId).values()].flatMap((plays) =>
    plays.filter((play, index) => index > 0 && isBetter(play, plays[index - 1])),
  ).length;
}
