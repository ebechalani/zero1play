// What becomes of a pasted list: new entries, and names for those that are saved already.
import { LANGS, newId, searchKey, type CurriculumNode, type Lang, type LocalizedText } from '@zero1/core';
import { isLevel, type Column, type Reading } from './paste.ts';
import { rank, treeOf, type Entry, type Item, type Level, type Texts } from './tree.ts';

interface Cell extends Texts {
  level: Level;
}

/** The longest text that can be saved. */
const LONGEST = 4000;

/** The entries that a row names, from the top level down. */
function entriesIn(row: readonly string[], columns: readonly Column[], lang: Lang): Cell[] {
  const cells: Cell[] = [];
  columns.forEach((column, i) => {
    const text = (row[i] ?? '').slice(0, LONGEST);
    if (isLevel(column)) cells.push({ level: column, title: text ? { [lang]: text } : {} });
    else if (column && text && cells.length > 0) {
      const cell = cells.at(-1)!;
      if (column === 'notes') cell.notes = { [lang]: text };
      else cell.title[column] = text;
    }
  });
  return cells.filter(({ title }) => Object.keys(title).length > 0).sort((a, b) => rank(a.level) - rank(b.level));
}

const isSame = (a: LocalizedText, b: LocalizedText) => LANGS.some((lang) => a[lang] && b[lang] && searchKey(a[lang]) === searchKey(b[lang]));

export interface Plan {
  /** What is new, each one after the entry it belongs to. */
  nodes: CurriculumNode[];
  /** Entries that are saved already and are named again. */
  known: ReadonlySet<string>;
  /** Some of them get names or notes that they did not have yet. */
  texts: ReadonlyMap<string, Texts>;
}

const without = (text: LocalizedText, known: LocalizedText = {}): LocalizedText => Object.fromEntries(Object.entries(text).filter(([lang]) => !known[lang as Lang]));
const isEmpty = (text: LocalizedText) => Object.keys(text).length === 0;

/**
 * Which entries the rows make below `parent`. Spreadsheets repeat the name of a unit in every row
 * or write it only once: either way it is one unit. The last name in a row is an entry of its own,
 * because a unit may have two lessons called "Review". What is saved already is not added again,
 * so the same table can be pasted once more when it has grown.
 */
export function planEntries({ rows, columns, lang }: Reading, parent: Entry): Plan {
  interface Place extends Required<Cell> {
    id: string;
    parentId: string | null;
    below: Place[];
    /** Missing for something new. */
    saved?: CurriculumNode;
    /** A row has ended with it. */
    isNamed?: boolean;
  }
  const placeOf = ({ id, data, children }: Entry): Place => ({ id, parentId: data.parentId, level: data.level, title: { ...data.title }, notes: { ...data.notes }, below: children.map(placeOf), saved: data });
  const top = placeOf(parent);
  const used = new Set<Place>();
  /** Where the next row can go on, from the top down. */
  let open: Place[] = [];
  for (const row of rows) {
    const cells = entriesIn(row, columns, lang);
    for (const { level, title, notes } of cells) {
      const isLast = level === cells.at(-1)!.level;
      open = open.filter((place) => rank(place.level) < rank(level));
      const above = open.at(-1) ?? top;
      let place = above.below.find((one) => one.level === level && isSame(one.title, title) && (!isLast || (one.saved ? !one.isNamed : one.below.length > 0)));
      if (!place) {
        place = { id: newId('curriculum'), parentId: above.id, level, title: {}, notes: {}, below: [] };
        above.below.push(place);
      }
      // The French name of a unit may only stand in one of its rows.
      Object.assign(place.title, without(title, place.title));
      Object.assign(place.notes, without(notes ?? {}, place.notes));
      place.isNamed ||= isLast;
      used.add(place);
      open.push(place);
    }
  }
  const nodes = [...used].flatMap(({ id, parentId, level, title, notes, saved }) => (saved ? [] : [{ id, parentId, level, title, ...(!isEmpty(notes) && { notes }), order: 0, sample: false }]));
  const known = [...used].flatMap(({ id, title, notes, saved }) => (saved ? [{ id, title: without(title, saved.title), notes: without(notes, saved.notes) }] : []));
  return { nodes, known: new Set(known.map(({ id }) => id)), texts: new Map(known.filter(({ title, notes }) => !isEmpty(title) || !isEmpty(notes)).map(({ id, ...texts }) => [id, texts])) };
}

/** How it will look below `parent`: the new entries, and those that they stand below. */
export function previewOf(items: readonly Item[], { nodes, known }: Pick<Plan, 'nodes' | 'known'>, parent: Entry): { entry: Entry; depth: number }[] {
  const shown = new Set([...known, ...nodes.map(({ id }) => id)]);
  const list = (entries: readonly Entry[], depth: number): { entry: Entry; depth: number }[] => entries.filter(({ id }) => shown.has(id)).flatMap((entry) => [{ entry, depth }, ...list(entry.children, depth + 1)]);
  return list(treeOf(items, nodes).byId.get(parent.id)?.children ?? [], 0);
}
