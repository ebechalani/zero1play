// Looking things up in the library: words, filters, order, and what is still missing.
import { hasText, pickText, PICTURE_KINDS, searchKey, stripTashkeel, tagNames, type AdminItem, type Catalog, type Category, type Lang, type LocalizedText, type Resource, type ResourceKind, type Status } from '@zero1/core';

export type Thing = AdminItem<'resource'>;

/** What a new picture lies in before somebody has chosen a category. No category has this id. */
export const NO_CATEGORY = 'unsorted';

const NAMES = ['name-en', 'name-fr', 'name-ar'] as const;
const VOICES = ['voice-en', 'voice-fr', 'voice-ar'] as const;
/** Without these a thing cannot be used well. A missing voice is fine: the device speaks then. */
const NEEDED = ['file', ...NAMES, 'category', 'rights'] as const;
export const GAPS = [...NEEDED, ...VOICES] as const;
export type Gap = (typeof GAPS)[number];
export const isNeeded = (gap: Gap) => (NEEDED as readonly Gap[]).includes(gap);

/** Has it what its kind is made of? */
function hasFile({ kind, image, rig, animation, sounds, audio, video }: Resource): boolean {
  if (kind === 'sound') return sounds.length > 0 || Object.values(audio).some(Boolean);
  return kind === 'video' ? Boolean(video) : Boolean(image || rig || animation);
}

export function gapsOf(resource: Resource, categories: ReadonlySet<string>): Gap[] {
  const isSpoken = PICTURE_KINDS.includes(resource.kind);
  const isMissing: Record<Gap, boolean> = {
    file: !hasFile(resource),
    'name-en': !hasText(resource.name, 'en'),
    'name-fr': !hasText(resource.name, 'fr'),
    'name-ar': !hasText(resource.name, 'ar'),
    category: !categories.has(resource.category),
    rights: !resource.rights.owner.trim() || !resource.rights.license.trim(),
    'voice-en': isSpoken && !resource.audio.en,
    'voice-fr': isSpoken && !resource.audio.fr,
    'voice-ar': isSpoken && !resource.audio.ar,
  };
  return GAPS.filter((gap) => isMissing[gap]);
}

export const ORDERS = ['newest', 'changed', 'name', 'category'] as const;
export type Order = (typeof ORDERS)[number];

export interface Search {
  words: string;
  kind: ResourceKind | '';
  /** `animals`, or `animals/farm` for a part of it. */
  category: string;
  tag: string;
  collection: string;
  /** `waiting` means changed since the last release. */
  status: Status | 'waiting' | '';
  gap: Gap | '';
  order: Order;
}
export const EVERYTHING: Search = { words: '', kind: '', category: '', tag: '', collection: '', status: '', gap: '', order: 'newest' };
export const isFiltered = (search: Search) => Object.entries(search).some(([key, value]) => key !== 'order' && value.trim() !== '');

interface Words {
  names: string[];
  all: string;
}
const keyOf = (text: LocalizedText) => searchKey(Object.values(text).join(' '));

interface FindContext {
  catalog: Catalog;
  lang: Lang;
  /** Time of the last release, or undefined when there is none. */
  releasedAt: string | undefined;
}

/** Prepares the words of every thing once, so that typing stays quick with thousands of them. */
export function createFinder() {
  const known = new WeakMap<Resource, Words>();
  let knownFor: Catalog | undefined;
  let nameOfTag = tagNames({ tags: [] });
  let nameOfCategory = new Map<string, string>();
  // The same few tags lie on thousands of things.
  const tagKeys = new Map<string, string[]>();
  const keysOf = (tag: string): string[] => {
    let keys = tagKeys.get(tag);
    if (!keys) tagKeys.set(tag, (keys = [tag, ...Object.values(nameOfTag(tag))].map(searchKey)));
    return keys;
  };
  const wordsOf = (resource: Resource): Words => {
    let words = known.get(resource);
    if (!words) {
      const names = [resource.name, resource.plural].flatMap((text) => Object.values(text ?? {}));
      // All in one go, line by line: it is each single call that takes time.
      const keys = searchKey([...names, resource.id, ...Object.values(resource.alt ?? {})].join('\n')).split('\n');
      const places = [nameOfCategory.get(resource.category) ?? '', nameOfCategory.get(`${resource.category}/${resource.subcategory}`) ?? ''];
      known.set(resource, (words = { names: keys.slice(0, names.length), all: [...keys, ...resource.tags.flatMap(keysOf), ...places].join('\n') }));
    }
    return words;
  };

  return function find(things: readonly Thing[], search: Search, { catalog, lang, releasedAt }: FindContext): Thing[] {
    // Tags and categories hardly ever change while somebody searches. Words that are a little old do no harm.
    if (!knownFor) {
      knownFor = catalog;
      nameOfTag = tagNames(catalog);
      nameOfCategory = new Map(
        catalog.categories.flatMap(({ id, name, subcategories }) => [[id, keyOf(name)] as const, ...subcategories.map((sub) => [`${id}/${sub.id}`, keyOf(sub.name)] as const)]),
      );
    }
    const words = searchKey(search.words).split(/\s+/).filter(Boolean);
    const phrase = words.join(' ');
    const [category, subcategory] = search.category.split('/');
    const categories = new Set(catalog.categories.map(({ id }) => id));
    const tag = search.tag && searchKey(search.tag);
    const inCollection = search.collection ? new Set(catalog.collections.find(({ id }) => id === search.collection)?.resourceIds) : null;

    const fits = ({ id, data, status, updatedAt }: Thing) =>
      (!search.kind || data.kind === search.kind) &&
      (!category || (data.category === category && (!subcategory || data.subcategory === subcategory))) &&
      (!search.status || (search.status === 'waiting' ? status !== 'draft' && (!releasedAt || updatedAt > releasedAt) : status === search.status)) &&
      (!inCollection || inCollection.has(id)) &&
      (!tag || data.tags.some((one) => keysOf(one).includes(tag))) &&
      (!search.gap || gapsOf(data, categories).includes(search.gap)) &&
      words.every((word) => wordsOf(data).all.includes(word));

    const found = things.filter(fits);
    const collator = new Intl.Collator(lang);
    const names = new Map(found.map((thing) => [thing, stripTashkeel(pickText(thing.data.name, lang)) || thing.id]));
    const byName = (a: Thing, b: Thing) => collator.compare(names.get(a)!, names.get(b)!);
    const place = new Map(catalog.categories.map(({ id, order }) => [id, order]));
    const placeOf = ({ data }: Thing) => place.get(data.category) ?? -1;
    const later = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);
    const orders: Record<Order, (a: Thing, b: Thing) => number> = {
      newest: (a, b) => later(a.data.createdAt, b.data.createdAt) || byName(a, b),
      changed: (a, b) => later(a.updatedAt, b.updatedAt) || byName(a, b),
      name: byName,
      category: (a, b) => placeOf(a) - placeOf(b) || (a.data.subcategory ?? '').localeCompare(b.data.subcategory ?? '') || byName(a, b),
    };
    /** 0 when a name is exactly what was typed, 1 when it begins with it, 2 when it contains it. */
    const distance = new Map<Thing, number>();
    if (phrase) {
      for (const thing of found) {
        const { names } = wordsOf(thing.data);
        distance.set(thing, names.includes(phrase) ? 0 : names.some((name) => name.startsWith(phrase)) ? 1 : names.some((name) => name.includes(phrase)) ? 2 : 3);
      }
    }
    return found.sort((a, b) => (distance.get(a) ?? 0) - (distance.get(b) ?? 0) || orders[search.order](a, b));
  };
}

/** Sorts a list into heaps, in the order in which they begin. */
export function groupBy<T, K>(list: readonly T[], keyOf: (one: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const one of list) {
    const key = keyOf(one);
    const group = groups.get(key);
    if (group) group.push(one);
    else groups.set(key, [one]);
  }
  return groups;
}

/** What most things of a category are: "Animals" are animals, "Food" are objects. */
export function usualKind(resources: readonly Resource[], category: string): ResourceKind {
  // Things that lie nowhere yet have nothing in common.
  if (category === NO_CATEGORY) return 'object';
  const counts = new Map<ResourceKind, number>();
  for (const resource of resources) if (resource.category === category) counts.set(resource.kind, (counts.get(resource.kind) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'object';
}

/** The shelf that belongs to a kind, such as the one for backgrounds. Most kinds have none of their own. */
export function shelfOfKind(resources: readonly Resource[], kind: ResourceKind): string | null {
  const [largest] = [...groupBy(resources.filter((resource) => resource.kind === kind && resource.category !== NO_CATEGORY), ({ category }) => category)].sort((a, b) => b[1].length - a[1].length);
  return kind !== 'object' && largest && usualKind(resources, largest[0]) === kind ? largest[0] : null;
}

/** What stands for all things of a kind: the picture of the category that most of them lie in, such as the lion for animals. */
export function coverOf(things: readonly Thing[], categories: readonly Category[]): Resource {
  const [largest] = [...groupBy(things, ({ data }) => data.category)].sort((a, b) => b[1].length - a[1].length)[0];
  const coverId = categories.find(({ id }) => id === largest)?.coverId;
  const canBeSeen = ({ data, status }: Thing) => status === 'published' && (data.image || data.rig);
  return (things.find(({ id }) => id === coverId) ?? things.find(canBeSeen) ?? things[0]).data;
}
