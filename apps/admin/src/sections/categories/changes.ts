// Several items that change together, and can all go back together: a new order, a name that
// two tags share from now on, a category that moves its pictures before it goes.
import { AdminError, type AdminItem, type ItemData, type ItemKind, type SaveInput, type Status } from '@zero1/core';
import type { Workspace } from '../../app/workspace.ts';

interface Ref {
  kind: ItemKind;
  id: string;
}
/** What becomes of an item. It may be asked again for a newer version, so it changes only what was meant. */
export interface Change extends Ref {
  to(data: ItemData): ItemData;
  /** Stays as it is when missing. */
  status?: Status;
}
export const changeOf = <K extends ItemKind>({ kind, id }: Pick<AdminItem<K>, 'kind' | 'id'>, to: (data: ItemData<K>) => ItemData<K>, status?: Status): Change => ({ kind, id, to: to as Change['to'], status });

export interface Changes {
  create?: readonly { kind: ItemKind; data: ItemData }[];
  change?: readonly Change[];
  /** Goes when everything else is saved, so that a failure never leaves something without a home. */
  remove?: readonly Ref[];
}

/** What was done, with everything that is needed to take it back. */
export interface Done {
  before: readonly AdminItem[];
  after: readonly AdminItem[];
  created: readonly AdminItem[];
  removed: readonly AdminItem[];
}

/** The server takes this many at once, all or nothing. */
const AT_ONCE = 1000;
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

export async function applyChanges(workspace: Workspace, { create = [], change = [], remove = [] }: Changes): Promise<Done> {
  const before: AdminItem[] = [];
  const after: AdminItem[] = [];
  const save = async (part: readonly Change[]) => {
    const old: AdminItem[] = [];
    const inputs = part.flatMap(({ kind, id, to, status }): SaveInput[] => {
      const item = workspace.item(kind, id);
      const data = item && to(item.data);
      if (!item || (same(data, item.data) && (status ?? item.status) === item.status)) return [];
      old.push(item as AdminItem);
      return [{ kind, id, data: data!, status: status ?? item.status, inCore: item.inCore, baseVersion: item.version }];
    });
    after.push(...(await workspace.saveMany(inputs)));
    before.push(...old);
  };
  const created = await workspace.saveMany(create.map(({ kind, data }) => ({ kind, id: data.id, data, status: 'published', inCore: true, baseVersion: null })));
  for (let from = 0; from < change.length; from += AT_ONCE) {
    const part = change.slice(from, from + AT_ONCE);
    try {
      await save(part);
    } catch (error) {
      if (!(error instanceof AdminError) || error.code !== 'conflict') throw error;
      // Somebody was faster. The same change goes on top of their version.
      await workspace.load();
      await save(part);
    }
  }
  const removed = remove.flatMap(({ kind, id }) => (workspace.item(kind, id) as AdminItem | undefined) ?? []);
  await workspace.remove(removed);
  return { before, after, created, removed };
}

/** Takes everything back, except what somebody has changed again since then. Tells whether there was such a thing. */
export async function undoChanges(workspace: Workspace, { before, after, created, removed }: Done): Promise<{ isComplete: boolean }> {
  const isUntouched = ({ kind, id, version }: AdminItem) => workspace.item(kind, id)?.version === version;
  const newOnes = created.filter(isUntouched);
  const untouched = new Set(after.filter(isUntouched).map(({ kind, id }) => `${kind}:${id}`));
  for (const { kind, id, version } of removed) await workspace.restore(kind, id, version);
  const back = before.filter(({ kind, id }) => untouched.has(`${kind}:${id}`));
  await applyChanges(workspace, { change: back.map((item) => changeOf(item, () => item.data, item.status)), remove: newOnes });
  return { isComplete: back.length === before.length && newOnes.length === created.length };
}
