import type { AuditEntry, ItemKind } from '@zero1/core';
import type { WorkspaceState } from '../../app/workspace.ts';

/** "version 7", "release 3 from 1" */
const numberIn = (detail: string | undefined) => Number(/\d+/.exec(detail ?? '')?.[0] ?? NaN);

/**
 * Has this browser already got everything that these entries of the log speak of?
 * A few lines of the log answer that. Without them the whole library would be loaded
 * again each time somebody comes back to the window.
 */
export function isKnown(entries: readonly AuditEntry[], { items, releases }: Pick<WorkspaceState, 'items' | 'releases'>): boolean {
  const seen = new Set<string>();
  return entries.every(({ action, kind, itemId, detail }) => {
    if (action === 'publish' || action === 'restore-release') return releases.some(({ release }) => release === numberIn(detail));
    if (!kind || !itemId || seen.has(`${kind}:${itemId}`)) return true;
    // The newest entry about an item tells how it is now.
    seen.add(`${kind}:${itemId}`);
    const item = items.get(kind as ItemKind)?.get(itemId);
    return action === 'remove' ? !item : item !== undefined && item.version >= numberIn(detail);
  });
}
