import type { AdminItem } from '@zero1/core';
import { nextOrder } from '../activities/path.ts';
import { changeOf, type Change } from '../categories/changes.ts';

/** The world in which children find what their own teacher made. */
export const CLASSROOM = 'my-classroom';

export type Game = AdminItem<'activity'>;

/** The games of a world in the order of its path, drafts included. The challenge is always the last one. */
export const gamesIn = (activities: readonly Game[], worldId: string): Game[] =>
  activities.filter(({ data }) => data.worldId === worldId).sort(({ data: a }, { data: b }) => Number(a.mastery) - Number(b.mastery) || a.order - b.order || a.id.localeCompare(b.id));

/** What children find on the path after the next release. */
export const readyOnes = (games: readonly Game[]) => games.filter(({ status }) => status === 'published');

/** Children see an island when it is ready and switched on. */
export const isOnMap = ({ status, data }: AdminItem<'world'>) => status === 'published' && data.enabled;

/** Games go to the end of the path of a world, or away from all of them. A world keeps its challenge, and has no second one. So the others become games like all the rest. */
export function movesTo(worldId: string | null, games: readonly Game[], activities: readonly Game[]): Change[] {
  const others = activities.filter(({ id }) => !games.some((game) => game.id === id)).map(({ data }) => data);
  const first = nextOrder(others, worldId);
  const hasOne = worldId === null || others.some((other) => other.worldId === worldId && other.mastery);
  const challenges = hasOne ? [] : games.filter(({ data }) => data.mastery);
  const challenge = challenges.find(({ data }) => data.worldId === worldId) ?? challenges[0];
  return games.map((game, i) => changeOf(game, (data) => ({ ...data, worldId, order: first + i, mastery: data.mastery && game === challenge })));
}
