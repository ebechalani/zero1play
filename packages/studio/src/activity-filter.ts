import { searchKey, type Activity, type Lang, type Library, type Mission, type Sequence } from '@zero1/core';

export interface Filter {
  words: string;
  /** Empty means all. */
  worldId: string;
  /** The kind of game, `STORY_KIND` or `LESSON_KIND`. */
  engineId: string;
  age: number | null;
}
export const NO_FILTER: Filter = { words: '', worldId: '', engineId: '', age: null };
export const isFiltered = (filter: Filter) => filter.words.trim() !== '' || filter.worldId !== '' || filter.engineId !== '' || filter.age !== null;

/** Stories and lessons stand among the games, as kinds of their own. */
export const STORY_KIND = 'story';
export const LESSON_KIND = 'lesson';

type Findable = Activity | Mission | Sequence;
const kindOf = (item: Findable) => ('engine' in item ? item.engine.id : 'scenes' in item ? STORY_KIND : LESSON_KIND);
/** A lesson leads through several worlds and belongs to none. */
const worldOf = (item: Findable) => ('worldId' in item ? item.worldId : null);

/**
 * Everything somebody could type to find an activity, a story or a lesson: its title, its world,
 * its skills and the names of its pictures, in all languages, because teachers do not always
 * search in the language they play in.
 */
export function searchText(item: Findable, library: Library, pictures: string[]): string {
  const { worlds, skills } = library.catalog;
  const names = [
    item.title,
    worlds.find((world) => world.id === worldOf(item))?.name,
    ...('skills' in item ? item.skills : []).map((id) => skills.find((skill) => skill.id === id)?.name),
    ...pictures.map((id) => library.resource(id)?.name),
  ];
  return searchKey(names.flatMap((name) => Object.values(name ?? {})).join(' '));
}

export function matches(item: Findable, text: string, filter: Filter): boolean {
  const { worldId, engineId, age } = filter;
  if (worldId && worldOf(item) !== worldId) return false;
  if (engineId && kindOf(item) !== engineId) return false;
  if (age !== null && (age < item.ageRange[0] || age > item.ageRange[1])) return false;
  return searchKey(filter.words)
    .split(/\s+/)
    .every((word) => text.includes(word));
}

/** The chosen language first, then world by world along their paths. */
export function inBrowsingOrder(library: Library, lang: Lang) {
  const place = new Map(library.catalog.worlds.map((world) => [world.id, world.order]));
  const key = (activity: Activity): number[] => [
    activity.languages.includes(lang) ? 0 : 1,
    (activity.worldId ? place.get(activity.worldId) : undefined) ?? 1000,
    activity.mastery ? 1 : 0,
    activity.order,
  ];
  return (a: Activity, b: Activity) => {
    const [first, second] = [key(a), key(b)];
    const at = first.findIndex((value, index) => value !== second[index]);
    return at < 0 ? a.id.localeCompare(b.id) : first[at] - second[at];
  };
}
