// What is in a pack, and what is in none.
import type { AdminItem, ItemKind, PackItem } from '@zero1/core';
import type { WorkspaceState } from '../../app/workspace.ts';
import type { PackContent } from '../activities/inspector/index.ts';
import { broughtAlong, hasNoHome } from '../activities/find.ts';

/** The colour of the box that every app has (packages/core/src/admin/compose.ts). */
export const CORE_COLOR = '#2563EB';

/** What nobody has chosen, but what the chosen things need. */
export const alongside = (pack: PackItem, content: PackContent) => ({
  activityIds: content.activityIds.filter((id) => !pack.activityIds.includes(id)),
  resourceIds: content.resourceIds.filter((id) => !pack.resourceIds.includes(id)),
});

/** Games, lessons and stories that are ready and still reach nobody: they are not for everybody, and nothing that goes out brings them along. */
export function homeless({ items }: Pick<WorkspaceState, 'items'>): AdminItem[] {
  const all = <K extends ItemKind>(kind: K) => [...(items.get(kind)?.values() ?? [])] as AdminItem<K>[];
  const packs = all('pack').filter(({ status }) => status === 'published');
  const brought = broughtAlong(packs, { lessons: all('sequence'), stories: all('mission') });
  const isLeft = (listed: (pack: PackItem) => readonly string[]) => {
    const ids = new Set(packs.flatMap(({ data }) => listed(data)));
    return ({ id, status, inCore }: AdminItem) => status === 'published' && !inCore && !ids.has(id);
  };
  return [
    ...all('activity').filter((item) => hasNoHome(item, brought)),
    ...all('sequence').filter(isLeft(({ sequenceIds }) => sequenceIds)),
    ...all('mission').filter(isLeft(({ missionIds }) => missionIds)),
  ] as AdminItem[];
}

/** The packs in the order that the administrators gave them. */
export const inOrder = (packs: readonly AdminItem<'pack'>[]) => [...packs].sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
