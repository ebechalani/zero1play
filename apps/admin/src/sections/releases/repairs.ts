import { hasText, ITEM_SCHEMAS, LANGS, usedResourceIds, type Activity, type AdminItem, type EngineRegistry, type ItemData, type ItemKind, type Lang, type LocalizedText, type PublishProblem, type Resource } from '@zero1/core';
import { whereUsed } from '../../app/references.ts';
import type { WorkspaceState } from '../../app/workspace.ts';
import { filesOf } from '../../starter/collection.ts';
import type { DeletedItem } from './deleted.ts';

type Items = Pick<WorkspaceState, 'items'>;
interface Key {
  kind: ItemKind;
  id: string;
}
type Level = PublishProblem['level'];

/**
 * What is wrong, told by its cause: one draft that seven games need is one trouble
 * with one repair, and not seven. Errors stop a release, warnings do not.
 */
export type Trouble = { level: Level; /** What is in trouble because of it. */ users: AdminItem[] } & (
  | { type: 'draft'; item: AdminItem; /** It and the drafts that it needs itself. */ drafts: AdminItem[] }
  | { type: 'deleted'; was: DeletedItem }
  /** Pictures without a name in one of the languages. */
  | { type: 'nameless'; lang: Lang }
  /** Whatever only a person can repair, in the words of the check. */
  | { type: 'other'; item?: AdminItem; messages: LocalizedText[] }
);

/** What an item cannot do without. */
function needsOf(item: AdminItem, engines: EngineRegistry): Key[] {
  const all = (kind: ItemKind, ids: readonly (string | null | undefined)[]): Key[] => ids.flatMap((id) => (id ? [{ kind, id }] : []));
  switch (item.kind) {
    case 'activity':
      return all('resource', usedResourceIds(item.data as Activity, engines));
    case 'sequence':
      return all('activity', (item.data as ItemData<'sequence'>).steps.map((step) => step.activityId));
    case 'mission':
      return all('activity', (item.data as ItemData<'mission'>).scenes.flatMap((scene) => (scene.type === 'activity' ? [scene.activityId] : [])));
    case 'pack': {
      const { resourceIds, activityIds, sequenceIds, missionIds } = item.data as ItemData<'pack'>;
      return [...all('resource', resourceIds), ...all('activity', activityIds), ...all('sequence', sequenceIds), ...all('mission', missionIds)];
    }
    default:
      return [];
  }
}

/** Every draft that has to be ready before this one can be, itself first. */
function draftsBelow(item: AdminItem, { items }: Items, engines: EngineRegistry): AdminItem[] {
  const found = new Set([item]);
  for (const one of found) {
    for (const { kind, id } of needsOf(one, engines)) {
      const needed = items.get(kind)?.get(id);
      if (needed?.status === 'draft') found.add(needed);
    }
  }
  return [...found];
}

/** The server names a missing file, but not who uses it. */
function findByFile(message: string | undefined, { items }: Items): AdminItem[] {
  const name = /^The file "(.+)" is missing/.exec(message ?? '')?.[1];
  if (!name) return [];
  return [...items.values()].flatMap((ofKind) => [...ofKind.values()]).filter((item) => filesOf(item.data).some((file) => file.name === name || file.hash.startsWith(name)));
}

const keyOf = ({ kind, id }: Key) => `${kind}:${id}`;

/** Sorts the problems of a release by what causes them: errors first, and what most things wait for before the rest. */
export function describeTroubles(problems: readonly PublishProblem[], state: Items, engines: EngineRegistry, removed: readonly DeletedItem[]): Trouble[] {
  const troubles = new Map<string, Trouble>();
  const add = (key: string, trouble: Trouble) => {
    const known = troubles.get(key);
    if (!known) return troubles.set(key, trouble);
    if (trouble.level === 'error') known.level = 'error';
    known.users = [...new Set([...known.users, ...trouble.users])];
  };
  /** A draft and something deleted can be repaired here. For anything else the check has to speak itself. */
  const addCause = (key: Key, level: Level, users: AdminItem[]): boolean => {
    const item = state.items.get(key.kind)?.get(key.id);
    const was = item ? undefined : removed.find((entry) => entry.kind === key.kind && entry.id === key.id);
    if (item?.status === 'draft') add(keyOf(key), { type: 'draft', level, item, drafts: draftsBelow(item, state, engines), users });
    else if (was) add(keyOf(key), { type: 'deleted', level, was, users });
    else return false;
    return true;
  };

  const byItem = new Map<string, { level: Level; messages: LocalizedText[] } & Partial<Key>>();
  for (const { level, message, kind, id } of problems) {
    const key = kind && id ? keyOf({ kind, id }) : `message:${message.en}`;
    const known = byItem.get(key);
    if (!known) byItem.set(key, { level, messages: [message], kind, id });
    else {
      known.messages.push(message);
      if (level === 'error') known.level = 'error';
    }
  }
  const isFailing = (key: Key) => byItem.get(keyOf(key))?.level === 'error';
  /** What an item needs and cannot have. A hidden picture still travels with what uses it. */
  const gapsOf = (item: AdminItem) =>
    needsOf(item, engines).filter((need) => {
      const status = state.items.get(need.kind)?.get(need.id)?.status;
      return status !== 'published' && !(need.kind === 'resource' && status === 'hidden');
    });
  const waiting: { item: AdminItem; level: Level; on: Key }[] = [];

  for (const [key, { level, messages, kind, id }] of byItem) {
    if (!kind || !id) {
      const [item, ...users] = findByFile(messages[0].en, state);
      add(key, { type: 'other', level, messages, item, users });
      continue;
    }
    const item = state.items.get(kind)?.get(id);
    // Said about a picture that worlds, themes or categories show.
    if (kind === 'resource' && item?.status !== 'published') {
      const users = whereUsed(state, engines, kind, id).filter((user) => ['world', 'theme', 'category', 'attribute'].includes(user.kind));
      if (!addCause({ kind, id }, level, users)) add(key, { type: 'other', level, messages, item, users });
      continue;
    }
    if (item && kind === 'resource' && level === 'warning') {
      const missing = LANGS.filter((lang) => !hasText((item.data as Resource).name, lang));
      for (const lang of missing) add(`nameless:${lang}`, { type: 'nameless', level, lang, users: [item] });
      if (missing.length > 0) continue;
    }
    // Nobody looked at what a broken item needs: its message is about itself.
    if (!item || !ITEM_SCHEMAS[kind].safeParse(item.data).success) {
      add(key, { type: 'other', level, messages, item, users: [] });
      continue;
    }
    const failing = kind === 'activity' ? [] : needsOf(item, engines).filter(isFailing);
    for (const on of failing) waiting.push({ item, level, on });
    const gaps = gapsOf(item);
    const unexplained = gaps.filter((gap) => !addCause(gap, level, [item]));
    // When what it needs is repaired, this is repaired too.
    if (unexplained.length === 0 && gaps.length + failing.length > 0) continue;
    const about = messages.filter((message) => unexplained.some((gap) => message.en?.includes(gap.id)));
    add(key, { type: 'other', level, messages: about.length > 0 ? about : messages, item, users: [] });
  }
  // A story waits for the picture that one of its games waits for.
  for (const { item, level, on } of waiting) {
    const game = state.items.get(on.kind)?.get(on.id);
    const known = troubles.get(keyOf(on));
    if (known) add(keyOf(on), { ...known, level, users: [item] });
    else if (game) for (const gap of gapsOf(game)) addCause(gap, level, [item]);
  }
  return [...troubles.values()].sort((a, b) => Number(b.level === 'error') - Number(a.level === 'error') || b.users.length - a.users.length);
}
