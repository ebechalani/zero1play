// Whether children can reach a goal with everything that is ready. One that nobody can reach
// would wait in every room for ever. It counts like `progress/rewards.ts` in the core does for
// a child who plays every game and does everything well.
import { LANGS, type AdminItem, type Lang, type Reward, type RewardRule } from '@zero1/core';
import { isOnMap } from '../worlds/games.ts';

export interface Content {
  activities: readonly AdminItem<'activity'>[];
  worlds: readonly AdminItem<'world'>[];
  missions: readonly AdminItem<'mission'>[];
  skills: readonly AdminItem<'skill'>[];
}
type Game = Content['activities'][number];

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

const isThere = ({ data }: Game, worldId?: string | null) => !worldId || data.worldId === worldId;
/** Some games only reward finishing. */
const starsOf = ({ data }: Game) => (data.rules.scoring === 'none' ? 1 : 3);
const hasChallenge = (games: readonly Game[], worldId?: string | null) => games.some((game) => game.data.mastery && isThere(game, worldId));

/** How far a child can get with these games, all of them ready, who plays in this language. */
function mostIn(lang: Lang, rule: RewardRule, all: readonly Game[], { worlds, skills }: Pick<Content, 'worlds' | 'skills'>): number {
  const games = all.filter(({ data }) => data.languages.includes(lang));
  switch (rule.kind) {
    case 'stars':
      return games.reduce((sum, game) => sum + starsOf(game), 0);
    case 'activities':
      return games.filter((game) => isThere(game, rule.worldId) && (!rule.engineId || game.data.engine.id === rule.engineId)).length;
    case 'worlds':
      return new Set(games.flatMap(({ data }) => data.worldId ?? [])).size;
    case 'mastery':
      return hasChallenge(all, rule.worldId)
        ? games.filter((game) => game.data.mastery && isThere(game, rule.worldId) && starsOf(game) >= 2).length
        : // Without a challenge it is the mastered skills that count.
          skills.filter(({ id, status, data }) => isReady({ status }) && (!rule.worldId || data.worldId === rule.worldId) && games.some((game) => game.data.skills.includes(id))).length;
    case 'surprises':
      return worlds.filter(isOnMap).reduce((sum, { data }) => sum + data.surprises.length, 0);
    default:
      // Better or harder: that can happen again and again.
      return games.length > 0 ? Infinity : 0;
  }
}

function limitOf(rule: RewardRule, games: readonly Game[], content: Content): Limit | null {
  if (!('count' in rule)) return null;
  const most = LANGS.map((lang) => ({ lang, most: mostIn(lang, rule, games, content) }));
  const short = most.filter((one) => one.most < rule.count);
  return short.length > 0 ? { most: Math.min(...short.map((one) => one.most)), langs: short.map(({ lang }) => lang) } : null;
}

/** What keeps children from reaching a goal, or from finding out where they can, or null when nothing does. */
export function troubleOf(rule: RewardRule, content: Content): Trouble | null {
  const { activities, worlds, missions } = content;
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
  if (rule.kind === 'mastery' && !hasChallenge(ready, rule.worldId)) return { why: 'noChallenge' };
  const never = limitOf(rule, ready, content);
  if (never) return { why: 'tooMany', ...never };
  const alone = limitOf(rule, ready.filter(({ inCore }) => inCore), content);
  return alone && { why: 'onlyPacks', ...alone };
}

/** How far every child can get without packs, in the language with the fewest games. Null when there is no end. */
export function mostOf(rule: RewardRule, content: Content): number | null {
  if (!('count' in rule)) return null;
  const most = limitOf({ ...rule, count: Infinity }, content.activities.filter((game) => isReady(game) && game.inCore), content)?.most;
  return most ?? null;
}

/** Games and stories that hand a reward over at their end, whatever its goal says. */
export const isGiven = (rewardId: string, { activities, missions }: Content): boolean =>
  activities.some((game) => isReady(game) && game.data.rewardId === rewardId) ||
  missions.some((story) => isReady(story) && story.data.scenes.some((scene) => scene.type === 'ending' && scene.rewardId === rewardId));

/** Why nobody will ever get a reward, or nobody who plays in one of the languages, or null. A game or a story that hands it over makes up for any goal. */
export function obstacleOf({ id, rule }: Pick<Reward, 'id' | 'rule'>, content: Content): Trouble | null {
  const trouble = troubleOf(rule, content);
  if (!trouble || trouble.why === 'onlyPacks' || isGiven(id, content)) return null;
  // The list of all games also has those of a world that is not on the map, and skills can stand in for a challenge.
  const isOnlyHard = trouble.why === 'notOnMap' || trouble.why === 'noChallenge';
  return isOnlyHard && !limitOf(rule, content.activities.filter(isReady), content) ? null : trouble;
}
