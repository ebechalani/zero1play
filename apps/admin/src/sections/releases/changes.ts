import { CORE_PACK_ID, ITEM_KINDS, type AdminItem, type ItemKind, type LocalizedText, type ReleasePreview } from '@zero1/core';
import { nameOf, type WorkspaceState } from '../../app/workspace.ts';
import type { DeletedItem } from './deleted.ts';
import type { Trouble } from './repairs.ts';

export type ChangeType = 'added' | 'changed' | 'removed';

export interface Change {
  kind: ItemKind;
  id: string;
  type: ChangeType;
  name: LocalizedText;
  /** Undefined when it was deleted. */
  item?: AdminItem;
  was?: DeletedItem;
  who?: string;
  at?: string;
}
export interface ChangeGroup {
  kind: ItemKind;
  changes: Change[];
  counts: Record<ChangeType, number>;
}

/** What people think of first comes first. */
const ORDER: readonly ItemKind[] = ['resource', 'activity', 'sequence', 'mission', 'pack', 'collection', 'world', 'theme', 'reward'];
const placeOf = (kind: ItemKind) => (ORDER.includes(kind) ? ORDER.indexOf(kind) : ORDER.length + ITEM_KINDS.indexOf(kind));
const TYPES: readonly ChangeType[] = ['added', 'changed', 'removed'];

type Workspace = Pick<WorkspaceState, 'items' | 'releases'>;

/** A pack gets a new version with everything that changes in it. It is a change of its own only when somebody worked on the pack itself. */
function packChanges(packs: ReleasePreview['packs'], { items, releases }: Workspace): ReleasePreview['changes'] {
  const since = releases.find((release) => release.current)?.publishedAt ?? '';
  const of = (change: string) => packs.filter((pack) => pack.id !== CORE_PACK_ID && pack.change === change).map(({ id }) => id);
  const found = { kind: 'pack' as const, added: of('new'), changed: of('updated').filter((id) => (items.get('pack')?.get(id)?.updatedAt ?? '') > since), removed: of('removed') };
  return found.added.length + found.changed.length + found.removed.length > 0 ? [found] : [];
}

/**
 * The ids of a preview as things with a name, newest first within what is new, changed and
 * removed. Whatever only seems to go away because something that it needs is missing belongs
 * to the troubles: it stays as soon as those are repaired.
 */
export function describeChanges({ changes, packs }: ReleasePreview, workspace: Workspace, removed: readonly DeletedItem[], troubles: readonly Trouble[]): ChangeGroup[] {
  const since = workspace.releases.find((release) => release.current)?.publishedAt ?? '';
  const deleted = new Map(removed.map((item) => [`${item.kind}:${item.id}`, item]));
  const held = new Set(troubles.flatMap((trouble) => (trouble.level === 'error' ? [...trouble.users, ...(trouble.type === 'other' && trouble.item ? [trouble.item] : [])] : [])));
  const describe = (kind: ItemKind, id: string, type: ChangeType): Change | null => {
    const item = workspace.items.get(kind)?.get(id);
    if (!item) {
      const was = deleted.get(`${kind}:${id}`);
      return { kind, id, type, name: { en: was?.name || id }, was, who: was?.who, at: was?.removedAt };
    }
    const isHeld = type === 'removed' && item.status === 'published' && held.has(item);
    if (isHeld && item.updatedAt <= since) return null;
    return { kind, id, type: isHeld ? 'changed' : type, name: nameOf(kind, item.data), item, who: item.updatedBy, at: item.updatedAt };
  };
  return [...changes, ...packChanges(packs, workspace)]
    .map((change) => {
      const all = TYPES.flatMap((type) => change[type].flatMap((id) => describe(change.kind, id, type) ?? [])).sort((a, b) => TYPES.indexOf(a.type) - TYPES.indexOf(b.type) || (b.at ?? '').localeCompare(a.at ?? ''));
      const count = (type: ChangeType) => all.filter((one) => one.type === type).length;
      return { kind: change.kind, changes: all, counts: { added: count('added'), changed: count('changed'), removed: count('removed') } };
    })
    .filter((group) => group.changes.length > 0)
    .sort((a, b) => placeOf(a.kind) - placeOf(b.kind));
}

export const countChanges = (groups: readonly ChangeGroup[]): number => groups.reduce((sum, { changes }) => sum + changes.length, 0);

/** Who has done how much of it, the busiest first. */
export function countByPerson(groups: readonly ChangeGroup[]): { who: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const { who } of groups.flatMap((group) => group.changes)) if (who) counts.set(who, (counts.get(who) ?? 0) + 1);
  return [...counts].map(([who, count]) => ({ who, count })).sort((a, b) => b.count - a.count);
}

/** Is there anything to publish? A pack can change without its items, for example its colour. */
export const isEmpty = ({ changes, packs }: ReleasePreview): boolean => changes.length === 0 && packs.every((pack) => pack.change === 'unchanged');

/** Two previews with the same fingerprint would publish the same thing. */
export function fingerprint({ nextRelease, changes, packs, problems }: ReleasePreview): string {
  return JSON.stringify([nextRelease, changes, packs.map(({ id, change, toVersion, downloadBytes }) => [id, change, toVersion, downloadBytes]), problems.map(({ level, message }) => [level, message.en])]);
}

/** Finished or not, these are not part of the release: drafts, and things that no pack takes along. */
export function findLeftBehind(preview: ReleasePreview, { items, releases }: Workspace): { drafts: AdminItem[]; homeless: AdminItem[] } {
  const since = releases.find((release) => release.current)?.publishedAt;
  const goesOut = new Set(preview.changes.flatMap(({ kind, added, changed }) => [...added, ...changed].map((id) => `${kind}:${id}`)));
  const all = [...items.values()].flatMap((ofKind) => [...ofKind.values()]).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return {
    drafts: all.filter((item) => item.status === 'draft'),
    // Whatever was saved since the last release and is ready, but does not go out, is in no pack.
    homeless: all.filter(
      (item) =>
        item.status === 'published' &&
        !item.inCore &&
        ['resource', 'activity', 'sequence', 'mission'].includes(item.kind) &&
        (!since || item.updatedAt > since) &&
        !goesOut.has(`${item.kind}:${item.id}`),
    ),
  };
}
