import { NO_FILTER, type Filter } from '@zero1/studio/activity-filter.ts';
import { paths } from '../../app/paths.ts';

/* What the list of all games shows is part of its address. So everybody comes back from a game to the place where they found it. */

/** The address of the list with this filter, at the card with this id. */
export function placeOf({ words, worldId, engineId, age }: Filter, at = ''): string {
  const all = { words: words.trim(), world: worldId, kind: engineId, age: age === null ? '' : String(age), at };
  const params = new URLSearchParams(Object.entries(all).filter(([, value]) => value !== ''));
  return params.size > 0 ? `${paths.browse}?${params}` : paths.browse;
}

export function filterOf(params: URLSearchParams): Filter {
  const age = Number(params.get('age'));
  return {
    words: params.get('words') ?? NO_FILTER.words,
    worldId: params.get('world') ?? NO_FILTER.worldId,
    engineId: params.get('kind') ?? NO_FILTER.engineId,
    age: Number.isInteger(age) && age > 0 ? age : NO_FILTER.age,
  };
}

/** The same place after another game was played. Any other address stays as it is. */
export const placeAfter = (from: string, activityId: string) => from.replace(/([?&]at=)[^&]*/, `$1${encodeURIComponent(activityId)}`);
