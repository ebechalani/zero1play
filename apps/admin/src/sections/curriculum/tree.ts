// The curriculum as a tree. Every entry is saved on its own and names the one above it.
// Entries are numbered from the top of the tree to its bottom, because everybody else reads
// them as one long list: teachers choose from it in the studio.
import { AdminError, CURRICULUM_LEVELS, hasText, LANGS, searchKey, type AdminItem, type CurriculumNode, type LocalizedText } from '@zero1/core';
import type { Workspace } from '../../app/workspace.ts';
import { writeOver } from '../../parts/two-writers.ts';
import { changeOf, type Changes, type Plan } from '../categories/changes.ts';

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
  /** The title of something that is saved already, as it stands in the form that made it. */
  corrected?: LocalizedText;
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
/** The entries that it stands next to, with itself among them. */
export const rowOf = ({ roots, lost }: Tree, entry: Entry): Entry[] => entry.parent?.children ?? (lost.includes(entry) ? lost : roots);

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
  const change = entries.flatMap(({ id, data: { parentId }, item, more, corrected }) =>
    item && (numbers.has(id) || parentId !== item.data.parentId || more || corrected)
      ? [
          changeOf(item, (data) => {
            const next = withTexts(data, more);
            return { ...next, title: { ...next.title, ...corrected }, ...(parentId !== item.data.parentId && { parentId }), order: numbers.get(id) ?? data.order };
          }),
        ]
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
  const to = ({ notes: theirs, ...data }: CurriculumNode): CurriculumNode => {
    const notes = writeOver(theirs, before.notes, now.notes);
    return { ...data, level: now.level === before.level ? data.level : now.level, title: writeOver(data.title, before.title, now.title), ...(isWritten(notes) && { notes }) };
  };
  return { change: [changeOf<'curriculum'>({ kind: 'curriculum', id: before.id }, to, 'published')] };
}

/* These three are worked out from the entries as they are when it is saved. Until then somebody
   else may have moved, added or deleted something, so a place is named by what stands there. */

/** Asks for the newest entries first. */
export const withNewest = (workspace: Workspace, make: (items: Item[]) => Changes): Plan => ({ kinds: ['curriculum'], make: () => make(workspace.all('curriculum')) });

const gone = (id: string) => new AdminError('not-found', `"${id}" does not exist.`);
export const mustBeThere = (tree: Tree, id: string): Entry => {
  const entry = tree.byId.get(id);
  if (!entry) throw gone(id);
  return entry;
};

/** New entries go to the end of what is below their parents. Others may get the names that they do not have yet. */
export function adding(items: readonly Item[], nodes: readonly CurriculumNode[], texts: ReadonlyMap<string, Texts> = new Map()): Changes {
  // Some may have been saved already, and only the answer got lost. Since then their names may have been corrected in the form.
  const saved = new Set(items.map(({ id }) => id));
  const tree = treeOf(items, nodes.filter(({ id }) => !saved.has(id)));
  for (const { id, parentId, title } of nodes) {
    if (parentId !== null) mustBeThere(tree, parentId);
    const entry = tree.byId.get(id)!;
    // Nobody else has written it since then: it is still its first version.
    if (entry.item?.version === 1 && LANGS.some((lang) => title[lang] && title[lang] !== entry.data.title[lang])) entry.corrected = title;
  }
  for (const [id, more] of texts) Object.assign(tree.byId.get(id) ?? {}, { more });
  return saving(tree);
}

/** An entry goes to another place, and everything below it comes along. It stands behind `after`, or first without one. */
export function moving(items: readonly Item[], id: string, parentId: string, after: string | null): Changes {
  const tree = treeOf(items);
  const entry = mustBeThere(tree, id);
  const { children } = mustBeThere(tree, parentId);
  const old = rowOf(tree, entry);
  old.splice(old.indexOf(entry), 1);
  // Behind all the others when that neighbour has left.
  children.splice(after === null ? 0 : children.findIndex((one) => one.id === after) + 1 || children.length, 0, entry);
  entry.data = { ...entry.data, parentId };
  return saving(tree);
}

/** The entries below another one stand in this order from now on. Without `parentId` it is what stands at the top, or what has lost its place. */
export function sorting(items: readonly Item[], parentId: string | null, ids: readonly string[]): Changes {
  const tree = treeOf(items);
  const isLost = parentId === null && tree.lost.some(({ id }) => ids.includes(id));
  const row = parentId !== null ? mustBeThere(tree, parentId).children : isLost ? tree.lost : tree.roots;
  if (!row.some(({ id }) => ids.includes(id))) throw gone(ids[0]);
  // What came in between goes to the end.
  const place = ({ id }: Entry) => (ids.includes(id) ? ids.indexOf(id) : ids.length);
  row.sort((a, b) => place(a) - place(b));
  return saving(tree);
}

/** A branch goes away. What somebody else has taken out of it or put into it since it was `seen` stays. The games that are linked to it stay, without the link. */
export function removing(items: readonly Item[], games: readonly Game[], seen: Entry): Changes {
  const now = treeOf(items).byId.get(seen.id);
  const known = new Set(branchOf(seen).map(({ id }) => id));
  const branch = now ? branchOf(now).filter(({ id }) => known.has(id)) : [];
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
