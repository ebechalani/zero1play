import type { AdminItem } from '@zero1/core';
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

/** Games go to the end of the path of another world. */
export function movesTo(worldId: string, games: readonly Game[], activities: readonly Game[]): Change[] {
  const next = 1 + Math.max(-1, ...gamesIn(activities, worldId).map(({ data }) => data.order));
  return games.map((game, i) => changeOf(game, (data) => ({ ...data, worldId, order: next + i })));
}
