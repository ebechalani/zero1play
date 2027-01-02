import { searchKey, type Activity, type Lang, type Library, type LocalizedText, type Mission, type Sequence } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { otherWords } from './kinds/other-words.ts';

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

/** "Battle of the pawns" is a game of chess, and its title does not say so. */
function kindOfGame(item: Findable, { catalog }: Library): { names: (LocalizedText | undefined)[]; more: string } {
  if (!('engine' in item)) return { names: [], more: '' };
  const engines: Partial<Record<string, { name: LocalizedText }>> = ENGINES;
  const template = catalog.templates.find(({ id }) => id === item.templateId);
  return { names: [engines[item.engine.id]?.name, template?.name], more: otherWords(item.engine.id, item.templateId, template?.group) };
}

/** Stands before the name of every picture in every language. */
const NAME = '\n';

/**
 * Everything somebody could type to find an activity, a story or a lesson: its title, its kind, its
 * world, its skills and the names of its pictures, in all languages, because teachers do not always
 * search in the language they play in.
 */
export function searchText(item: Findable, library: Library, pictures: string[]): string {
  const { worlds, skills } = library.catalog;
  const kind = kindOfGame(item, library);
  const words = (names: (LocalizedText | undefined)[], before = ' ') => names.flatMap((name) => Object.values(name ?? {})).map((name) => before + searchKey(name));
  const sentences = words([
    item.title,
    ...kind.names,
    worlds.find((world) => world.id === worldOf(item))?.name,
    ...('skills' in item ? item.skills : []).map((id) => skills.find((skill) => skill.id === id)?.name),
  ]);
  return [...sentences, ` ${searchKey(kind.more)}`, ...words(pictures.map((id) => library.resource(id)?.name), NAME)].join('');
}

/** Arabic writes these small words, such as "and" and "with", together with the next one. */
const JOINED = ['و', 'ب', 'ل', 'ك', 'ف'];

/**
 * Whether a text from `searchText` has this word. Who looks for "السودوكو" finds "سودوكو", too, but only where
 * a word begins: "ألوان" has no article, and its rest is also the end of "حيوان".
 */
export function hasWord(text: string, word: string): boolean {
  if (text.includes(word)) return true;
  if (!word.startsWith('ال') || word.length <= 4) return false;
  const bare = word.slice(2);
  const begins = (form: string, ...after: string[]) => after.some((sign) => ` ${text}`.includes(sign + form));
  // Nobody writes three lams: "for the playing" is "للعب".
  if (begins(bare, ' ', NAME) || begins((bare.startsWith('ل') ? 'ل' : 'لل') + bare, ' ', NAME)) return true;
  // The name of a picture never begins with "with": a penguin, "بطريق", is not "with a way". And many a short word only looks like that: "واحد" is not "and Sunday".
  return bare.length > 3 && JOINED.some((letter) => begins(letter + bare, ' '));
}

export function matches(item: Findable, text: string, filter: Filter): boolean {
  const { worldId, engineId, age } = filter;
  if (worldId && worldOf(item) !== worldId) return false;
  if (engineId && kindOf(item) !== engineId) return false;
  if (age !== null && (age < item.ageRange[0] || age > item.ageRange[1])) return false;
  return searchKey(filter.words)
    .split(/\s+/)
    .every((word) => hasWord(text, word));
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
