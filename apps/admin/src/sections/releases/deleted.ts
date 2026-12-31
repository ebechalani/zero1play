// What was deleted. The servers list it with an English name and nothing else: how it looked
// and what it is called in the other languages is in its history, who deleted it in the log.
import { useEffect } from 'react';
import type { AdminBackend, AdminItem } from '@zero1/core';
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { useWorkspace } from '../../app/context.tsx';
import type { Workspace } from '../../app/workspace.ts';

export type DeletedItem = Awaited<ReturnType<AdminBackend['removed']>>[number] & {
  /** Unknown when that was before the log begins. */
  who?: string;
};

/** More than this no server gives at once. */
export const MOST_ENTRIES = 1000;

/** Everything that is deleted now, the newest first. */
export async function listDeleted(backend: AdminBackend): Promise<DeletedItem[]> {
  const [removed, entries] = await Promise.all([backend.removed(), backend.audit(MOST_ENTRIES)]);
  return removed.map((item) => ({ ...item, who: entries.find(({ action, kind, itemId }) => action === 'remove' && kind === item.kind && itemId === item.id)?.who }));
}

/** Saves it again, as it was. */
export async function bringBack(workspace: Workspace, { kind, id }: Pick<DeletedItem, 'kind' | 'id'>): Promise<AdminItem> {
  const versions = (await workspace.backend.history(kind, id)).map(({ version }) => version);
  return workspace.restore(kind, id, Math.max(...versions));
}

/** Something may be deleted, brought back, changed and deleted again. */
export const keyOfDeleted = ({ kind, id, removedAt }: DeletedItem) => `${kind}:${id}:${removedAt}`;

interface LastVersions extends StoreApi<ReadonlyMap<string, AdminItem>> {
  ask(item: DeletedItem): void;
}

function createLastVersions(backend: AdminBackend): LastVersions {
  const store = createStore<ReadonlyMap<string, AdminItem>>(() => new Map());
  const asked = new Set<string>();
  return {
    ...store,
    ask(deleted) {
      const { kind, id } = deleted;
      const key = keyOfDeleted(deleted);
      if (asked.has(key)) return;
      asked.add(key);
      backend.history(kind, id).then(
        ([newest]) => {
          if (!newest) return;
          const { version, status, data, savedAt, savedBy } = newest;
          const item = { kind, id, version, status, data, inCore: false, updatedAt: savedAt, updatedBy: savedBy } as AdminItem;
          store.setState(new Map(store.getState()).set(key, item), true);
        },
        // Without it the icon and the English name stay, and the next one who looks asks again.
        () => asked.delete(key),
      );
    },
  };
}

const known = new WeakMap<AdminBackend, LastVersions>();
export function lastVersionsOf(backend: AdminBackend): LastVersions {
  let versions = known.get(backend);
  if (!versions) known.set(backend, (versions = createLastVersions(backend)));
  return versions;
}

/** A deleted thing as it was, as soon as the server has answered. */
export function useLastVersion(deleted: DeletedItem | undefined): AdminItem | undefined {
  const versions = lastVersionsOf(useWorkspace().backend);
  useEffect(() => {
    if (deleted) versions.ask(deleted);
  }, [versions, deleted]);
  return useStore(versions, (state) => deleted && state.get(keyOfDeleted(deleted)));
}
