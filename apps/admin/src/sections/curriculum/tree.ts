// The curriculum as a tree. Every entry is saved on its own and names the one above it.
// Entries are numbered from the top of the tree to its bottom, because everybody else reads
// them as one long list: teachers choose from it in the studio.
import { CURRICULUM_LEVELS, hasText, LANGS, searchKey, type AdminItem, type CurriculumNode, type LocalizedText } from '@zero1/core';
import { changeOf, type Changes } from '../categories/changes.ts';

export type Level = CurriculumNode['level'];
export type Item = AdminItem<'curriculum'>;
export type Game = AdminItem<'activity'>;
/** Names and notes for an entry that did not have them yet. */
export interface Texts {
  title: LocalizedText;
  notes?: LocalizedText;
}

export interface Entry {
  id: string;
  data: CurriculumNode;
  /** As it is saved. Missing for something new. */
  item?: Item;
  more?: Texts;
  parent: Entry | null;
  children: Entry[];
}
export interface Tree {
  /** The curricula. */
  roots: Entry[];
  /** Entries whose place is gone, for example because only they were brought back. */
  lost: Entry[];
  byId: ReadonlyMap<string, Entry>;
}

/** Whether there are words in any language. */
export const isWritten = (text?: LocalizedText) => LANGS.some((lang) => hasText(text, lang));

export const rank = (level: Level) => CURRICULUM_LEVELS.indexOf(level);

/** An entry with everything below it, from the top down. */
export const branchOf = (entry: Entry): Entry[] => [entry, ...entry.children.flatMap(branchOf)];
const everything = ({ roots, lost }: Tree): Entry[] => [...roots, ...lost].flatMap(branchOf);
/** What stands above an entry, from the top down. */
export const wayTo = ({ parent }: Entry): Entry[] => (parent ? [...wayTo(parent), parent] : []);

/** The saved entries, and new ones behind them. */
export function treeOf(items: readonly Item[], added: readonly CurriculumNode[] = []): Tree {
  const saved = items.map((item): Entry => ({ id: item.id, data: item.data, item, parent: null, children: [] }));
  saved.sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
  const entries = [...saved, ...added.map((data): Entry => ({ id: data.id, data, parent: null, children: [] }))];
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const tree: Tree = { roots: [], lost: [], byId };
  for (const entry of entries) {
    const parent = byId.get(entry.data.parentId ?? '');
    if (parent && parent !== entry && !wayTo(parent).includes(entry)) {
      entry.parent = parent;
      parent.children.push(entry);
    } else (entry.data.level === 'curriculum' ? tree.roots : tree.lost).push(entry);
  }
  return tree;
}

/* ---------- Levels ---------- */

/** What can stand below an entry, or at the top. */
export const levelsBelow = (parent: Entry | null): Level[] => (parent ? CURRICULUM_LEVELS.slice(rank(parent.data.level) + 1) : ['curriculum']);

/** The level of a new entry: like the last one that is there already, or simply the next one. */
export const usualLevel = (parent: Entry | null): Level | undefined => parent?.children.at(-1)?.data.level ?? levelsBelow(parent)[0];

/** What an entry could be instead, while everything stays where it is. */
export function levelsFor({ parent, children, data: { level } }: Entry): Level[] {
  const lowest = Math.min(CURRICULUM_LEVELS.length, ...children.map((child) => rank(child.data.level)));
  return CURRICULUM_LEVELS.filter((one) => one === level || (parent && rank(one) > rank(parent.data.level) && rank(one) < lowest));
}

/** Where an entry can go: below everything that stands higher. */
export function placesFor(tree: Tree, entry: Entry): Entry[] {
  const own = new Set(branchOf(entry));
  return everything(tree).filter((place) => rank(place.data.level) < rank(entry.data.level) && !own.has(place));
}

/* ---------- Finding ---------- */

/** Whether all the words are in the titles of these entries or in their notes, in any language. */
export function matches(entries: readonly Entry[], words: string): boolean {
  const text = searchKey(entries.flatMap(({ data: { title, notes } }) => LANGS.flatMap((lang) => [title[lang] ?? '', notes?.[lang] ?? ''])).join(' '));
  return searchKey(words)
    .split(/\s+/)
    .every((word) => text.includes(word));
}

/** What a search shows: the entries that fit, and the way that leads to them. */
export interface Found {
  fitting: ReadonlySet<string>;
  way: ReadonlySet<string>;
}

/** `kept` stays in view in any case, because somebody is writing there. */
export function findIn(tree: Tree, words: string, kept?: string | null): Found {
  const found = everything(tree).filter((entry) => matches([entry], words));
  const here = kept ? tree.byId.get(kept) : undefined;
  return { fitting: new Set(found.map(({ id }) => id)), way: new Set([...found.flatMap(wayTo), ...(here ? [...wayTo(here), here] : [])].map(({ id }) => id)) };
}

/* ---------- Games ---------- */

/** The games that work on an entry or on something below it. */
export function gamesIn(tree: Tree, games: readonly Game[]): Map<string, readonly Game[]> {
  const linked = new Map<string, Game[]>();
  for (const game of games) for (const id of new Set(game.data.objectiveIds)) linked.set(id, [...(linked.get(id) ?? []), game]);
  const all = new Map<string, readonly Game[]>();
  const collect = ({ id, children }: Entry): readonly Game[] => {
    const here = [...new Set([...(linked.get(id) ?? []), ...children.flatMap(collect)])];
    all.set(id, here);
    return here;
  };
  for (const entry of [...tree.roots, ...tree.lost]) collect(entry);
  return all;
}

/* ---------- Changing it ---------- */

/** Numbers are this far apart where there is room, */
const WIDE = 1000;
/** and this far when something is squeezed in between. */
const CLOSE = 10;

/** The longest row of entries whose numbers rise already, by their places in the list. */
function longestRise(numbers: readonly (number | undefined)[]): Set<number> {
  const before: number[] = [];
  /** Where the lowest end of a rise of each length is. */
  const ends: number[] = [];
  numbers.forEach((number, i) => {
    if (number === undefined) return;
    const length = ends.findLastIndex((end) => numbers[end]! < number) + 1;
    before[i] = ends[length - 1] ?? -1;
    ends[length] = i;
  });
  const rise = new Set<number>();
  for (let i = ends.at(-1) ?? -1; i >= 0; i = before[i]) rise.add(i);
  return rise;
}

/** New numbers for entries that do not stand in this order yet. As many as possible keep theirs, so that little has to be saved. */
export function renumbered(entries: readonly Entry[]): Map<string, number> {
  const numbers = entries.map(({ item }) => item?.data.order);
  const stays = longestRise(numbers);
  const first = Math.min(...stays);
  const next = new Map<string, number>();
  let last = stays.size > 0 ? numbers[first]! - WIDE * first : 0;
  let i = 0;
  while (i < entries.length) {
    if (stays.has(i)) {
      last = numbers[i++]!;
      continue;
    }
    // Everything up to the next one that stays and leaves enough room before it.
    let end = i + 1;
    while (end < entries.length && !(stays.has(end) && numbers[end]! - last > end - i)) end++;
    const step = end < entries.length ? Math.min(CLOSE, Math.floor((numbers[end]! - last) / (end - i + 1))) : WIDE;
    while (i < end) next.set(entries[i++].id, (last += step));
  }
  return next;
}

/** What has to be saved so that everything stands as it does in this tree. */
function saving(tree: Tree): Changes {
  const entries = everything(tree);
  const numbers = renumbered(entries);
  const create = entries.flatMap(({ id, data, item }) => (item ? [] : [{ kind: 'curriculum' as const, data: { ...data, order: numbers.get(id)! } }]));
  const change = entries.flatMap(({ id, data: { parentId }, item, more }) =>
    item && (numbers.has(id) || parentId !== item.data.parentId || more)
      ? [changeOf(item, (data) => ({ ...withTexts(data, more), parentId, order: numbers.get(id) ?? data.order }))]
      : [],
  );
  return { create, change };
}

/** What is written already stays as it is. */
function withTexts(data: CurriculumNode, more: Texts | undefined): CurriculumNode {
  if (!more) return data;
  const notes = more.notes && { ...more.notes, ...data.notes };
  return { ...data, title: { ...more.title, ...data.title }, ...(notes && { notes }) };
}

/** What somebody has written in the form of an entry. What they left alone stays as it is, because somebody else may have written there meanwhile. */
export function rewriting(before: CurriculumNode, now: Pick<CurriculumNode, 'level' | 'title' | 'notes'>): Changes {
  const written = (theirs: LocalizedText = {}, old: LocalizedText = {}, own: LocalizedText = {}): LocalizedText =>
    Object.fromEntries(
      LANGS.flatMap((lang) => {
        const text = ((own[lang] ?? '') === (old[lang] ?? '') ? theirs : own)[lang]?.trim();
        return text ? [[lang, text]] : [];
      }),
    );
  const to = ({ notes: theirs, ...data }: CurriculumNode): CurriculumNode => {
    const notes = written(theirs, before.notes, now.notes);
    return { ...data, level: now.level === before.level ? data.level : now.level, title: written(data.title, before.title, now.title), ...(isWritten(notes) && { notes }) };
  };
  return { change: [changeOf<'curriculum'>({ kind: 'curriculum', id: before.id }, to, 'published')] };
}

/** New entries go to the end of what is below their parents. Others may get the names that they do not have yet. */
export function adding(items: readonly Item[], nodes: readonly CurriculumNode[], texts: ReadonlyMap<string, Texts> = new Map()): Changes {
  const tree = treeOf(items, nodes);
  for (const [id, more] of texts) Object.assign(tree.byId.get(id) ?? {}, { more });
  return saving(tree);
}

/** An entry goes to another place, and everything below it comes along. */
export function moving(items: readonly Item[], id: string, parentId: string | null, index: number): Changes {
  const tree = treeOf(items);
  const siblings = (parent: Entry | null | undefined) => parent?.children ?? tree.roots;
  const entry = tree.byId.get(id);
  if (!entry) return {};
  const old = tree.lost.includes(entry) ? tree.lost : siblings(entry.parent);
  old.splice(old.indexOf(entry), 1);
  siblings(tree.byId.get(parentId ?? '')).splice(index, 0, entry);
  entry.data = { ...entry.data, parentId };
  return saving(tree);
}

/** The entries below another one stand in this order from now on. */
export function sorting(items: readonly Item[], ids: readonly string[]): Changes {
  const tree = treeOf(items);
  // What came in between goes to the end.
  const place = ({ id }: Entry) => (ids.includes(id) ? ids.indexOf(id) : ids.length);
  (tree.byId.get(ids[0])?.parent?.children ?? tree.roots).sort((a, b) => place(a) - place(b));
  return saving(tree);
}

/** A branch goes away. The games that are linked to it stay, without the link. */
export function removing(entry: Entry, games: readonly Game[]): Changes {
  const branch = branchOf(entry);
  const gone = new Set(branch.map(({ id }) => id));
  return {
    change: games
      .filter(({ data }) => data.objectiveIds.some((id) => gone.has(id)))
      .map((game) => changeOf(game, (data) => ({ ...data, objectiveIds: data.objectiveIds.filter((id) => !gone.has(id)) }))),
    // From the bottom up: should it break off, nothing is left without its place.
    remove: branch.flatMap(({ item }) => item ?? []).reverse(),
  };
}

/** From now on it is the real curriculum, with everything below it. */
export const adopting = (entry: Entry): Changes => ({
  change: branchOf(entry).flatMap(({ item }) => (item?.data.sample ? [changeOf(item, (data) => ({ ...data, sample: false }))] : [])),
});
