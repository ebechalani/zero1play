import { useDeferredValue, useMemo, useState } from 'react';
import type { Resource, ResourceKind } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useStudioNotes } from '../host.tsx';
import { dayOfYear, EVERYTHING, findResources, shelvesOf, takeStock, type Search, type Shelves } from './find.ts';

export interface LibrarySearch {
  search: Search;
  change(part: Partial<Search>): void;
  found: Resource[];
  shelves: Shelves;
  /** Is any filter besides the words and the shelf on? */
  filtered: boolean;
  /** Worth choosing from, among what is on the shelf now. */
  options: { groups: string[]; facts: string[] };
}

/** The state of looking something up: the shelf, the words, the filters, and what they find. */
export function useLibrarySearch(kinds: readonly ResourceKind[] | null, start: Partial<Search> = {}): LibrarySearch {
  const library = useLibrary();
  const { revision, catalog } = library;
  const notes = useStudioNotes((state) => state.notes);
  const collections = useStudioNotes((state) => state.collections);
  const [search, setSearch] = useState<Search>({ ...EVERYTHING, ...start });
  const wanted = useDeferredValue(search);
  const kindKey = kinds?.join() ?? '';
  // The revision stands for the content of the library, the key for the list of kinds.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stock = useMemo(() => takeStock(library.resources(), catalog, kinds), [library, revision, kindKey]);
  const found = useMemo(() => findResources(wanted, stock, { notes, collections }, catalog), [wanted, stock, notes, collections, catalog]);
  const shelves = useMemo(() => shelvesOf(stock, { collections }, catalog, dayOfYear()), [stock, collections, catalog]);

  const { shelf } = wanted;
  const options = useMemo(() => {
    const here = findResources({ ...EVERYTHING, shelf }, stock, { notes, collections }, catalog);
    const groups = [...new Set(here.flatMap(({ subcategory }) => subcategory ?? []))];
    const counts = new Map<string, number>();
    for (const { attributes } of here) for (const [id, value] of Object.entries(attributes)) counts.set(`${id}:${value}`, (counts.get(`${id}:${value}`) ?? 0) + 1);
    const facts = catalog.attributes.flatMap(({ id, values }) => values.map((value) => `${id}:${value.id}`)).filter((fact) => (counts.get(fact) ?? 0) >= 2);
    return { groups: groups.length > 1 ? groups : [], facts };
  }, [shelf, stock, notes, collections, catalog]);

  return {
    search,
    change: (part) => setSearch((before) => ({ ...before, ...part })),
    found,
    shelves,
    filtered: search.group !== '' || search.age !== null || search.fact !== '' || search.named !== null,
    options,
  };
}
