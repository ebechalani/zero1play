// Things carry tags as plain words, in any language. Here the words and the translated tags come together.
import { AdminError, LANGS, searchKey, type AdminItem, type LocalizedText, type Resource, type Status, type Tag } from '@zero1/core';
import { lostTexts, writeOver } from '../../parts/two-writers.ts';
import { changeOf, type Change, type Changes, type Done } from './changes.ts';

type Thing = Pick<AdminItem<'resource'>, 'id' | 'data'>;
type TagItem = Pick<AdminItem<'tag'>, 'id' | 'data'>;

const keysOf = (name: LocalizedText) => Object.values(name).map(searchKey).filter(Boolean);
/** The word that things carry for a tag: the English one, when there is one. */
export const wordFor = (name: LocalizedText): string => LANGS.map((lang) => name[lang]?.trim()).find(Boolean) ?? '';

/** Which tag a word belongs to. When two tags share a word, the first one has it, as everywhere else. */
function owners(tags: readonly Tag[]): Map<string, string> {
  const owner = new Map<string, string>();
  for (const { id, name } of tags) for (const key of keysOf(name)) if (!owner.has(key)) owner.set(key, id);
  return owner;
}
/** The words that belong to these tags and to no other one. */
export const wordsOf = (tags: readonly Tag[], ids: readonly string[]): ReadonlySet<string> => new Set([...owners(tags)].filter(([, id]) => ids.includes(id)).map(([key]) => key));

interface TagUse {
  /** The things that carry each tag, by the id of the tag. */
  things: ReadonlyMap<string, readonly string[]>;
  /** Words on things that nobody has translated yet, with the things that carry them. */
  strangers: ReadonlyMap<string, readonly string[]>;
}

export function tagUse(tags: readonly Tag[], resources: readonly Pick<Resource, 'id' | 'tags'>[]): TagUse {
  const owner = owners(tags);
  const things = new Map<string, string[]>(tags.map(({ id }) => [id, []]));
  const strangers = new Map<string, { word: string; ids: string[] }>();
  for (const { id, tags: words } of resources) {
    // A thing that carries a tag in two languages counts once.
    const seen = new Set<string>();
    for (const word of words) {
      const key = searchKey(word);
      const tag = owner.get(key);
      if (!key || seen.has(tag ?? key)) continue;
      seen.add(tag ?? key);
      if (tag) things.get(tag)!.push(id);
      // Numbers are the same in every language.
      else if (!/^\d+$/.test(key)) strangers.set(key, { word: strangers.get(key)?.word ?? word, ids: [...(strangers.get(key)?.ids ?? []), id] });
    }
  }
  return { things, strangers: new Map([...strangers.values()].map(({ word, ids }) => [word, ids])) };
}

/** Writes one word in place of others, or takes them off, on all things that carry them. */
export function reword(things: readonly Thing[], from: ReadonlySet<string>, to: string | null): Change[] {
  const next = (words: readonly string[]) => {
    const seen = new Set<string>();
    return words.flatMap((word) => {
      const now = from.has(searchKey(word)) ? to : word;
      if (!now || seen.has(searchKey(now))) return [];
      seen.add(searchKey(now));
      return [now];
    });
  };
  return things.filter(({ data }) => data.tags.some((word) => from.has(searchKey(word)))).map(({ id }) => changeOf({ kind: 'resource', id }, (data) => ({ ...data, tags: next(data.tags) })));
}

/** When a tag gets new names, the things that carry an old one that is gone get the new one. */
export function renameOn(things: readonly Thing[], old: ReadonlySet<string>, name: LocalizedText): Change[] {
  const kept = new Set(keysOf(name));
  return reword(things, new Set([...old].filter((key) => !kept.has(key))), wordFor(name));
}

/** One name out of several: what the first one lacks comes from the others. */
export const joinNames = (names: readonly LocalizedText[]): LocalizedText =>
  Object.fromEntries(LANGS.flatMap((lang) => names.flatMap((name) => name[lang]?.trim() || []).slice(0, 1).map((text) => [lang, text])));

/* These are worked out from the newest tags and things. Somebody else may have renamed a tag a
   moment ago, and then the things carry a word that nobody has seen here yet. */

const dataOf = (tags: readonly TagItem[]) => tags.map(({ data }) => data);

/** What somebody has written in place of the names they have `seen`. The things go along. */
export function renaming(tags: readonly TagItem[], things: readonly Thing[], seen: TagItem, mine: LocalizedText, status?: Status): Changes {
  const { id } = seen;
  const name = writeOver(tags.find((tag) => tag.id === id)?.data.name, seen.data.name, mine);
  return { change: [changeOf({ kind: 'tag', id }, (data) => ({ ...data, name }), status), ...renameOn(things, wordsOf(dataOf(tags), [id]), name)] };
}

export const deleting = (tags: readonly TagItem[], things: readonly Thing[], ids: readonly string[]): Changes => ({
  change: reword(things, wordsOf(dataOf(tags), ids), null),
  remove: ids.map((id) => ({ kind: 'tag', id })),
});

/** The first tag stays, and gets what the others have. */
export function joining(tags: readonly TagItem[], things: readonly Thing[], ids: readonly string[]): Changes {
  const [first, ...others] = ids.map((id) => tags.find((tag) => tag.id === id));
  if (!first) throw new AdminError('not-found', `tag:${ids[0]}`);
  const name = joinNames([first, ...others].flatMap((tag) => tag?.data.name ?? []));
  return {
    change: [changeOf({ kind: 'tag', id: first.id }, (data) => ({ ...data, name })), ...reword(things, wordsOf(dataOf(tags), ids), wordFor(name))],
    remove: ids.slice(1).map((id) => ({ kind: 'tag', id })),
  };
}

/** What somebody else has called it since it was opened, when that is gone now. */
export const lostNames =
  (opened: AdminItem<'tag'> | AdminItem<'skill'>, name: LocalizedText) =>
  ({ before }: Done): string[] => {
    const theirs = before.find(({ kind, id }) => kind === opened.kind && id === opened.id) as typeof opened | undefined;
    return lostTexts(theirs?.data.name, opened.data.name, name);
  };

/** Another tag that already has one of these names. */
export function sameName(tags: readonly Tag[], id: string | null, name: LocalizedText): Tag | undefined {
  const wanted = new Set(keysOf(name));
  return tags.find((tag) => tag.id !== id && keysOf(tag.name).some((key) => wanted.has(key)));
}
