import { hasText, LANGS, PICTURE_KINDS, type AdminItem, type ItemKind, type Lang, type Resource } from '@zero1/core';
import { nameOf, type WorkspaceState } from '../../app/workspace.ts';
import type { Trouble } from '../releases/repairs.ts';
import { obstacleOf } from '../rewards/reach.ts';

export type UnfinishedId = 'activities' | 'rewards' | 'drafts' | `name-${Lang}` | 'voices';
export interface Unfinished {
  id: UnfinishedId;
  items: AdminItem[];
  /** How many could have it, where that says more than the number that lack it. */
  of?: number;
}

const newestFirst = (a: AdminItem, b: AdminItem) => b.updatedAt.localeCompare(a.updatedAt);

/** What is still missing in the library, the most important first. Hidden things are left in peace. */
export function findUnfinished({ items }: Pick<WorkspaceState, 'items'>, troubles: readonly Trouble[]): Unfinished[] {
  const all = [...items.values()]
    .flatMap((ofKind) => [...ofKind.values()])
    .filter((item) => item.status !== 'hidden')
    .sort(newestFirst);
  const of = <K extends ItemKind>(kind: K) => [...(items.get(kind)?.values() ?? [])] as AdminItem<K>[];
  const content = { activities: of('activity'), worlds: of('world'), missions: of('mission'), skills: of('skill') };
  const speaking = all.filter((item) => item.kind === 'resource' && PICTURE_KINDS.includes((item.data as Resource).kind));
  const silent = speaking.filter((item) => LANGS.some((lang) => hasText((item.data as Resource).name, lang) && !(item.data as Resource).audio[lang]));
  const found: Unfinished[] = [
    { id: 'activities', items: troubles.flatMap((trouble) => (trouble.type === 'other' && trouble.level === 'warning' && trouble.item?.kind === 'activity' ? [trouble.item] : [])) },
    // The world or the story of a goal may have been deleted since.
    { id: 'rewards', items: of('reward').filter(({ status, data }) => status === 'published' && data.enabled && obstacleOf(data, content)).sort(newestFirst) },
    { id: 'drafts', items: all.filter((item) => item.status === 'draft') },
    ...LANGS.map((lang): Unfinished => ({ id: `name-${lang}`, items: all.filter((item) => item.kind !== 'difficulty' && !hasText(nameOf(item.kind, item.data), lang)) })),
    { id: 'voices', items: silent, of: speaking.length },
  ];
  return found.filter((entry) => entry.items.length > 0);
}
