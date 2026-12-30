// Whether children can reach a goal with everything that is ready. One that nobody can reach
// would wait in every room for ever.
import { LANGS, type AdminItem, type Lang, type RewardRule } from '@zero1/core';
import { isOnMap } from '../worlds/games.ts';

export interface Content {
  activities: readonly AdminItem<'activity'>[];
  worlds: readonly AdminItem<'world'>[];
  missions: readonly AdminItem<'mission'>[];
}

/** `most` is how far children get today, in these languages. */
interface Limit {
  most: number;
  langs: readonly Lang[];
}
export type Trouble =
  | { why: 'worldGone' | 'notOnMap' | 'noChallenge' | 'storyGone' | 'notReady' }
  | ({ why: 'tooMany' } & Limit)
  /** The games that every app has are not enough, but those of the packs are. */
  | ({ why: 'onlyPacks' } & Limit);

const isReady = ({ status }: Pick<AdminItem, 'status'>) => status === 'published';

/** How far a child can get with these games, all of them ready and in a language of the child. */
function mostWith(games: readonly AdminItem<'activity'>[], rule: RewardRule, worlds: Content['worlds']): number {
  const isThere = ({ data }: AdminItem<'activity'>, worldId?: string | null) => !worldId || data.worldId === worldId;
  switch (rule.kind) {
    case 'stars':
      return games.length * 3;
    case 'activities':
      return games.filter((game) => isThere(game, rule.worldId) && (!rule.engineId || game.data.engine.id === rule.engineId)).length;
    case 'worlds':
      return worlds.filter((world) => isOnMap(world) && games.some((game) => isThere(game, world.id))).length;
    case 'mastery':
      return games.filter((game) => game.data.mastery && isThere(game, rule.worldId)).length;
    case 'surprises':
      return worlds.filter(isOnMap).reduce((sum, { data }) => sum + data.surprises.length, 0);
    default:
      // Better or harder: that can happen again and again.
      return games.length > 0 ? Infinity : 0;
  }
}

function limitOf(rule: RewardRule, games: readonly AdminItem<'activity'>[], worlds: Content['worlds']): Limit | null {
  if (!('count' in rule)) return null;
  const most = LANGS.map((lang) => ({ lang, most: mostWith(games.filter(({ data }) => data.languages.includes(lang)), rule, worlds) }));
  const short = most.filter((one) => one.most < rule.count);
  return short.length > 0 ? { most: Math.min(...short.map((one) => one.most)), langs: short.map(({ lang }) => lang) } : null;
}

/** What keeps children from reaching a goal, or null when nothing does. */
export function troubleOf(rule: RewardRule, { activities, worlds, missions }: Content): Trouble | null {
  if (rule.kind === 'mission') {
    const story = missions.find(({ id }) => id === rule.missionId);
    return !story ? { why: 'storyGone' } : isReady(story) ? null : { why: 'notReady' };
  }
  const ready = activities.filter(isReady);
  if ('worldId' in rule && rule.worldId) {
    const world = worlds.find(({ id }) => id === rule.worldId);
    if (!world) return { why: 'worldGone' };
    if (!isOnMap(world)) return { why: 'notOnMap' };
  }
  if (rule.kind === 'mastery' && mostWith(ready, rule, worlds) === 0) return { why: 'noChallenge' };
  const never = limitOf(rule, ready, worlds);
  if (never) return { why: 'tooMany', ...never };
  const alone = limitOf(rule, ready.filter(({ inCore }) => inCore), worlds);
  return alone && { why: 'onlyPacks', ...alone };
}

/** How far every child can get without packs, in the language with the fewest games. Null when there is no end. */
export function mostOf(rule: RewardRule, { activities, worlds }: Content): number | null {
  if (!('count' in rule)) return null;
  const most = limitOf({ ...rule, count: Infinity }, activities.filter((game) => isReady(game) && game.inCore), worlds)?.most;
  return most ?? null;
}

/** Games and stories that hand a reward over at their end, whatever its goal says. */
export const isGiven = (rewardId: string, { activities, missions }: Content): boolean =>
  activities.some((game) => isReady(game) && game.data.rewardId === rewardId) ||
  missions.some((story) => isReady(story) && story.data.scenes.some((scene) => scene.type === 'ending' && scene.rewardId === rewardId));
