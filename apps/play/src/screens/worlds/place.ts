import { isFiltered, NO_FILTER, type Filter } from '@zero1/studio/activity-filter.ts';
import { paths } from '../../app/paths.ts';

/* What the list of all games shows is part of its address. So everybody comes back from a game to the place where they found it. */

/** What the list shows, and how. */
export interface Place extends Filter {
  /** A downloaded pack. It takes the place of a world. */
  packId: string;
  /** The newest games of all worlds and packs, in the place of one of them. */
  isNew: boolean;
  /** The tools of grown-ups are out: fields to search with, and a menu on every card. */
  tools: boolean;
  /** The screen that led here, for whoever came by another way than the map. */
  from: string;
}
export const EVERYTHING: Place = { ...NO_FILTER, packId: '', isNew: false, tools: false, from: '' };

/** Somebody looks for more than a world or a pack, and needs to see for what. */
const isSearch = (filter: Filter) => isFiltered({ ...filter, worldId: '' });

/** The address of the list that shows this, at the card with this id. */
export function placeOf(place: Partial<Place>, at = ''): string {
  const { words, worldId, packId, isNew, engineId, age, tools, from } = { ...EVERYTHING, ...place };
  const hasTools = tools && !isSearch({ words, worldId, engineId, age });
  const all = { words: words.trim(), world: worldId, pack: packId, new: isNew ? '1' : '', kind: engineId, age: age === null ? '' : String(age), tools: hasTools ? '1' : '', from, at };
  const params = new URLSearchParams(Object.entries(all).filter(([, value]) => value !== ''));
  return params.size > 0 ? `${paths.browse}?${params}` : paths.browse;
}

export function placeFrom(params: URLSearchParams): Place {
  const age = Number(params.get('age'));
  const filter: Filter = {
    words: params.get('words') ?? NO_FILTER.words,
    worldId: params.get('world') ?? NO_FILTER.worldId,
    engineId: params.get('kind') ?? NO_FILTER.engineId,
    age: Number.isInteger(age) && age > 0 ? age : NO_FILTER.age,
  };
  return { ...filter, packId: params.get('pack') ?? '', isNew: params.has('new'), tools: params.has('tools') || isSearch(filter), from: params.get('from') ?? '' };
}

/** The same place after another game was played. Any other address stays as it is. */
export const placeAfter = (from: string, activityId: string) => from.replace(/([?&]at=)[^&]*/, `$1${encodeURIComponent(activityId)}`);
