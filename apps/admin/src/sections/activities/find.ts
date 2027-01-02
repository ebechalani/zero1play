// Looking for games: words, filters, order, and what needs somebody's attention.
import { pickText, searchKey, stripTashkeel, usedResourceIds, type AdminItem, type EngineRegistry, type Lang, type Library, type Status } from '@zero1/core';
import { hasWord, searchText } from '@zero1/studio/activity-filter.ts';
import type { Game } from '../worlds/games.ts';
import { isFine, type Check } from './inspector/index.ts';
import { alongPath } from './path.ts';

/** Stands for the games that belong to no world. No world has this id. */
export const NO_WORLD = 'none';
export const ORDERS = ['path', 'newest', 'changed', 'name'] as const;
export type Order = (typeof ORDERS)[number];
/** `problems`: something is not right. `home`: ready, but neither for everybody nor in a pack. `new`: has the sign "New", which somebody has to take off one day. */
export type Need = 'problems' | 'home' | 'new';

export interface Search {
  words: string;
  world: string;
  engine: string;
  /** `waiting` means changed since the last release. */
  status: Status | 'waiting' | '';
  lang: Lang | '';
  age: string;
  need: Need | '';
  order: Order;
}
export const EVERYTHING: Search = { words: '', world: '', engine: '', status: '', lang: '', age: '', need: '', order: 'path' };
export const isFiltered = (search: Search) => Object.entries(search).some(([key, value]) => key !== 'order' && value.trim() !== '');

type Packs = readonly AdminItem<'pack'>[];
type Together = { lessons: readonly AdminItem<'sequence'>[]; stories: readonly AdminItem<'mission'>[] };

/** The games that somebody gets with the next release because a pack, a lesson or a story brings them. */
export function broughtAlong(packs: Packs, { lessons, stories }: Together): ReadonlySet<string> {
  const isReady = ({ status }: AdminItem) => status === 'published';
  const ready = packs.filter(isReady).map(({ data }) => data);
  const travels = (listed: (pack: Packs[number]['data']) => readonly string[]) => {
    const ids = new Set(ready.flatMap(listed));
    return (item: AdminItem) => isReady(item) && (item.inCore || ids.has(item.id));
  };
  return new Set([
    ...ready.flatMap(({ activityIds }) => activityIds),
    ...lessons.filter(travels(({ sequenceIds }) => sequenceIds)).flatMap(({ data }) => data.steps.map(({ activityId }) => activityId)),
    ...stories.filter(travels(({ missionIds }) => missionIds)).flatMap(({ data }) => data.scenes.flatMap((scene) => (scene.type === 'activity' ? [scene.activityId] : []))),
  ]);
}
export const hasNoHome = ({ id, status, inCore }: AdminItem<'activity'>, brought: ReadonlySet<string>) => status === 'published' && !inCore && !brought.has(id);

interface FindContext {
  library: Library;
  engines: EngineRegistry;
  lang: Lang;
  /** Time of the last release, or undefined when there is none. */
  releasedAt: string | undefined;
  brought: ReadonlySet<string>;
  checks: ReadonlyMap<string, Check>;
}

/** Prepares the words of every game once, so that typing stays quick with thousands of them. */
export function createFinder() {
  const known = new WeakMap<object, string>();
  return function find(games: readonly Game[], search: Search, { library, engines, lang, releasedAt, brought, checks }: FindContext): Game[] {
    const wordsOf = ({ id, data }: Game) => {
      let words = known.get(data);
      if (words === undefined) known.set(data, (words = `${searchText(data, library, usedResourceIds(data, engines))} ${searchKey(id)}`));
      return words;
    };
    const words = searchKey(search.words).split(/\s+/).filter(Boolean);
    const worlds = new Map(library.catalog.worlds.map(({ id, order }) => [id, order]));
    const age = Number(search.age);
    const fits = (game: Game) => {
      const { id, data, status, updatedAt } = game;
      const check = checks.get(id);
      return (
        (!search.world || (search.world === NO_WORLD ? !worlds.has(data.worldId ?? '') : data.worldId === search.world)) &&
        (!search.engine || data.engine.id === search.engine) &&
        (!search.status || (search.status === 'waiting' ? status !== 'draft' && (!releasedAt || updatedAt > releasedAt) : status === search.status)) &&
        (!search.lang || data.languages.includes(search.lang)) &&
        (!search.age || (data.ageRange[0] <= age && age <= data.ageRange[1])) &&
        (search.need !== 'problems' || (check !== undefined && !isFine(check))) &&
        (search.need !== 'home' || hasNoHome(game, brought)) &&
        (search.need !== 'new' || data.isNew) &&
        words.every((word) => hasWord(wordsOf(game), word))
      );
    };
    const collator = new Intl.Collator(lang);
    const found = games.filter(fits);
    const names = new Map(found.map((game) => [game, stripTashkeel(pickText(game.data.title, lang)) || game.id]));
    const byName = (a: Game, b: Game) => collator.compare(names.get(a)!, names.get(b)!);
    const later = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);
    /** Games without a world come at the end. */
    const placeOf = ({ data }: Game) => worlds.get(data.worldId ?? '') ?? Infinity;
    const byWorld = (a: Game, b: Game) => (placeOf(a) === placeOf(b) ? 0 : placeOf(a) - placeOf(b)) || (a.data.worldId ?? '').localeCompare(b.data.worldId ?? '');
    const orders: Record<Order, (a: Game, b: Game) => number> = {
      path: (a, b) => byWorld(a, b) || (worlds.has(a.data.worldId ?? '') ? alongPath(a.data, b.data) : byName(a, b)),
      newest: (a, b) => later(a.data.createdAt, b.data.createdAt) || byName(a, b),
      changed: (a, b) => later(a.updatedAt, b.updatedAt) || byName(a, b),
      name: byName,
    };
    return found.sort(orders[search.order]);
  };
}
