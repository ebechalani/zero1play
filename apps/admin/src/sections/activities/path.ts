// The place of a game on the path of its world.
import type { Activity } from '@zero1/core';

type Stop = Pick<Activity, 'id' | 'order' | 'mastery'>;
type Placed = Stop & Pick<Activity, 'worldId'>;

/** The order in which children meet the games of a world. The challenge is always the last one. */
export const alongPath = (a: Stop, b: Stop): number => Number(a.mastery) - Number(b.mastery) || a.order - b.order || a.id.localeCompare(b.id);

/**
 * The number that puts a game at this place between the others, so that only this one game
 * changes. Null when its neighbours have the same number and leave no room.
 */
export function orderAt(others: readonly Pick<Stop, 'order'>[], index: number): number | null {
  const before = others[index - 1]?.order;
  const after = others[index]?.order;
  if (before === undefined) return after === undefined ? 0 : after - 1;
  const next = Math.floor(before) + 1;
  if (after === undefined || next < after) return next;
  const middle = (before + after) / 2;
  return before < middle && middle < after ? middle : null;
}

/** The number of a new game at the end of the path of a world, before its challenge. */
export function nextOrder(games: readonly Placed[], worldId: string | null): number {
  const path = worldId === null ? [] : games.filter((game) => game.worldId === worldId && !game.mastery).sort(alongPath);
  return orderAt(path, path.length)!;
}

/** A game that somebody makes or copies here. It has the sign "New" until somebody takes it off. */
export const madeHere = (game: Activity): Activity => ({ ...game, origin: 'zero1', isNew: true });
