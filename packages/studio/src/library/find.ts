import {
  hasText,
  searchKey,
  tagNames,
  type Catalog,
  type Collection,
  type Lang,
  type LocalCollection,
  type LocalizedText,
  type Resource,
  type ResourceKind,
  type ResourceNote,
} from '@zero1/core';

/**
 * Where to look: everything, `favorites`, `recent`, a group such as `category:animals`,
 * a set from the library such as `set:farm`, or somebody's own collection, `own:abc`.
 */
export type ShelfId = string;

export interface Search {
  shelf: ShelfId;
  words: string;
  /** A smaller group inside the category. */
  group: string;
  age: number | null;
  /** A fact such as `color:red`. */
  fact: string;
  /** Only what has a name in this language. */
  named: Lang | null;
}
export const EVERYTHING: Search = { shelf: 'all', words: '', group: '', age: null, fact: '', named: null };

export interface Shelf {
  id: ShelfId;
  name: LocalizedText;
  color: string;
  /** Its picture stands for the shelf. */
  cover: Resource | undefined;
  count: number;
}

export interface Shelves {
  categories: Shelf[];
  /** Ready-made sets, those of the season first. */
  sets: Shelf[];
  own: Shelf[];
}

export interface Notes {
  notes: ReadonlyMap<string, ResourceNote>;
  collections: readonly LocalCollection[];
}

/** Is this day of the year inside the season? A season may go over New Year. Both ends count. */
export function inSeason({ from, to }: NonNullable<Collection['season']>, day: string): boolean {
  return from <= to ? from <= day && day <= to : day >= from || day <= to;
}
export const dayOfYear = (date = new Date()) => `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Everything of the wanted kinds that may be used, and what one could type to find it. */
export interface Stock {
  resources: Resource[];
  byId: Map<string, Resource>;
  /** Names, then everything else that describes it. */
  words: Map<string, { names: string[]; more: string }>;
}

export function takeStock(all: readonly Resource[], catalog: Catalog, kinds: readonly ResourceKind[] | null): Stock {
  const order = new Map(catalog.categories.map((category) => [category.id, category.order]));
  const place = (resource: Resource) => order.get(resource.category) ?? 1000;
  const resources = all
    .filter((resource) => resource.status === 'published' && (!kinds || kinds.includes(resource.kind)))
    // Sorting keeps the order of the library inside each category.
    .sort((a, b) => place(a) - place(b));

  const nameOfTag = tagNames(catalog);
  const texts = (...names: (LocalizedText | undefined)[]) => names.flatMap((name) => Object.values(name ?? {}));
  const words = new Map(
    resources.map((resource) => {
      const category = catalog.categories.find(({ id }) => id === resource.category);
      const group = category?.subcategories.find(({ id }) => id === resource.subcategory);
      const facts = Object.entries(resource.attributes).map(([id, value]) => catalog.attributes.find((one) => one.id === id)?.values.find((one) => one.id === value)?.name);
      return [
        resource.id,
        {
          names: texts(resource.name, resource.plural).map(searchKey),
          more: searchKey([...texts(category?.name, group?.name, ...facts, ...resource.tags.map(nameOfTag)), ...resource.tags].join(' ')),
        },
      ];
    }),
  );
  return { resources, byId: new Map(resources.map((resource) => [resource.id, resource])), words };
}

/** 0 for the name itself, more for worse matches, null for none. */
function rank({ names, more }: { names: string[]; more: string }, wanted: string): number | null {
  if (names.includes(wanted)) return 0;
  if (names.some((name) => name.startsWith(wanted))) return 1;
  const parts = wanted.split(/\s+/);
  const everywhere = names.join(' ');
  if (parts.every((part) => names.some((name) => name.split(/\s+/).some((word) => word.startsWith(part))))) return 2;
  if (parts.every((part) => everywhere.includes(part))) return 3;
  return parts.every((part) => everywhere.includes(part) || more.includes(part)) ? 4 : null;
}

const known = (ids: readonly string[], stock: Stock) => ids.flatMap((id) => stock.byId.get(id) ?? []);

function onShelf(shelf: ShelfId, stock: Stock, { notes, collections }: Notes, catalog: Catalog): Resource[] {
  const [kind, id] = [shelf.split(':', 1)[0], shelf.slice(shelf.indexOf(':') + 1)];
  switch (kind) {
    case 'favorites':
      return stock.resources.filter((resource) => notes.get(resource.id)?.favorite);
    case 'recent': {
      const usedAt = (resource: Resource) => notes.get(resource.id)?.usedAt ?? '';
      return stock.resources.filter(usedAt).sort((a, b) => usedAt(b).localeCompare(usedAt(a)));
    }
    case 'category':
      return stock.resources.filter((resource) => resource.category === id);
    case 'set':
      return known(catalog.collections.find((set) => set.id === id)?.resourceIds ?? [], stock);
    case 'own':
      return known(collections.find((set) => set.id === id)?.resourceIds ?? [], stock);
    default:
      return stock.resources;
  }
}

/** What is on the shelf and fits the filters. With words, the best matches come first. */
export function findResources(search: Search, stock: Stock, notes: Notes, catalog: Catalog): Resource[] {
  const { shelf, group, age, fact, named } = search;
  const words = searchKey(search.words);
  const [attribute, value] = fact.split(':');
  const found = onShelf(shelf, stock, notes, catalog).filter(
    (resource) =>
      (!group || resource.subcategory === group) &&
      (age === null || (age >= resource.ageRange[0] && age <= resource.ageRange[1])) &&
      (!fact || resource.attributes[attribute] === value) &&
      (!named || hasText(resource.name, named)),
  );
  if (!words) return found;
  return found
    .map((resource) => ({ resource, rank: rank(stock.words.get(resource.id)!, words) }))
    .filter((entry): entry is { resource: Resource; rank: number } => entry.rank !== null)
    .sort((a, b) => a.rank - b.rank)
    .map(({ resource }) => resource);
}

/** The shelves on which something stands. */
export function shelvesOf(stock: Stock, { collections }: Pick<Notes, 'collections'>, catalog: Catalog, today: string): Shelves {
  const perCategory = new Map<string, Resource[]>();
  for (const resource of stock.resources) {
    const list = perCategory.get(resource.category);
    if (list) list.push(resource);
    else perCategory.set(resource.category, [resource]);
  }
  const categories = [...catalog.categories]
    .sort((a, b) => a.order - b.order)
    .flatMap(({ id, name, color, coverId }): Shelf[] => {
      const members = perCategory.get(id);
      if (!members) return [];
      return [{ id: `category:${id}`, name, color, cover: (coverId ? stock.byId.get(coverId) : undefined) ?? members[0], count: members.length }];
    });
  // An uploaded picture may name a category that nobody has described yet. It must not disappear.
  for (const [id, members] of perCategory) {
    if (!catalog.categories.some((category) => category.id === id)) {
      categories.push({ id: `category:${id}`, name: { en: id }, color: '#8593C4', cover: members[0], count: members.length });
    }
  }
  const sets = catalog.collections
    .filter(({ season }) => !season || inSeason(season, today))
    .sort((a, b) => Number(Boolean(b.season)) - Number(Boolean(a.season)))
    .map(({ id, name, color, resourceIds }) => ({ id: `set:${id}`, name, color, members: known(resourceIds, stock) }))
    .filter(({ members }) => members.length > 0)
    .map(({ members, ...shelf }): Shelf => ({ ...shelf, cover: members[0], count: members.length }));
  const own = collections.map(({ id, name, color, resourceIds }): Shelf => {
    const members = known(resourceIds, stock);
    return { id: `own:${id}`, name: { en: name }, color, cover: members[0], count: members.length };
  });
  return { categories, sets, own };
}
