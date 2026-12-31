// Several items that change together, and can all go back together: a new order, a name that
// two tags share from now on, a category that moves its pictures before it goes.
import { AdminError, type AdminItem, type ItemData, type ItemKind, type SaveInput, type Status } from '@zero1/core';
import type { Workspace } from '../../app/workspace.ts';
import { bringBack } from '../releases/deleted.ts';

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

/**
 * Changes that depend on all items of some kinds, such as a new order, or a name for everything
 * that carries it. They are worked out from the newest items when it is their turn, and once more
 * when somebody else was faster even then.
 */
export interface Plan {
  kinds: readonly ItemKind[];
  make(): Changes;
}

/** For something that a plan needs, and that somebody else may have deleted. */
export function mustBeThere(workspace: Workspace, kind: ItemKind, id: string): void {
  if (!workspace.item(kind, id)) throw new AdminError('not-found', `${kind}:${id}`);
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
const keyOf = ({ kind, id }: Ref) => `${kind}:${id}`;
const itemOf = (workspace: Workspace, { kind, id }: Ref) => workspace.item(kind, id) as AdminItem | undefined;

/** One save, and the item as it was before. Without one it is new. */
interface Step {
  input: SaveInput;
  old?: AdminItem;
}

/** Saves what is new and what becomes different. Both `make` and whether an item `isMeant` are asked again when somebody else was faster. */
async function save(workspace: Workspace, make: () => Changes, isMeant: (item: AdminItem) => boolean = () => true): Promise<Omit<Done, 'removed'> & { changes: Changes }> {
  const toCreate = ({ kind, data }: NonNullable<Changes['create']>[number]): Step => {
    // It is there already when only the answer of the server got lost the last time.
    const known = itemOf(workspace, { kind, id: data.id });
    return { input: { kind, id: data.id, data, status: known?.status ?? 'published', inCore: known?.inCore ?? true, baseVersion: known?.version ?? null } };
  };
  const toChange = ({ kind, id, to, status }: Change): Step | undefined => {
    const old = itemOf(workspace, { kind, id });
    if (!old || !isMeant(old)) return undefined;
    const data = to(old.data);
    if (same(data, old.data) && (status ?? old.status) === old.status) return undefined;
    return { old, input: { kind, id, data, status: status ?? old.status, inCore: old.inCore, baseVersion: old.version } };
  };
  const [before, after, created]: AdminItem[][] = [[], [], []];
  let changes: Changes = {};
  let steps: (() => Step | undefined)[] = [];
  for (let from = 0; from === 0 || from < steps.length; from += AT_ONCE) {
    let part: Step[] = [];
    const saved = await workspace.change(() => {
      // Once a part of it is saved, the rest stays as it was worked out.
      if (from === 0) {
        changes = make();
        steps = [...(changes.create ?? []).map((one) => () => toCreate(one)), ...(changes.change ?? []).map((one) => () => toChange(one))];
      }
      part = steps.slice(from, from + AT_ONCE).flatMap((step) => step() ?? []);
      return part.map(({ input }) => input);
    });
    const old = part.flatMap((step) => step.old ?? []);
    const known = new Set(old.map(keyOf));
    before.push(...old);
    for (const item of saved) (known.has(keyOf(item)) ? after : created).push(item);
  }
  return { before, after, created, changes };
}

export async function applyChanges(workspace: Workspace, wanted: Changes | Plan): Promise<Done> {
  if ('make' in wanted) await Promise.all(wanted.kinds.map((kind) => workspace.load(kind)));
  const { changes, ...done } = await save(workspace, 'make' in wanted ? wanted.make : () => wanted);
  const { create = [], change = [], remove = [] } = changes;
  // What somebody else has deleted meanwhile is left out. When that was everything, nobody may hear that it is saved.
  const isNothingElse = change.length > 0 && create.length + remove.length === 0;
  if (isNothingElse && !change.some((one) => itemOf(workspace, one))) throw new AdminError('not-found', keyOf(change[0]));
  const removed = remove.flatMap((one) => itemOf(workspace, one) ?? []);
  await workspace.remove(removed);
  return { ...done, removed };
}

/** Takes everything back, except what somebody has changed again since then. Tells whether there was such a thing. */
export async function undoChanges(workspace: Workspace, { before, after, created, removed }: Done): Promise<{ isComplete: boolean }> {
  // Deleting and bringing back do not notice what somebody else has done. So it has to be known before that.
  if (created.length + removed.length > 0) await workspace.load();
  const versions = new Map([...created, ...after].map((item) => [keyOf(item), item.version]));
  const isUntouched = (item: AdminItem) => item.version === versions.get(keyOf(item));
  const missing = removed.filter((one) => !itemOf(workspace, one));
  // As it was when it was deleted. Somebody else may have changed it shortly before.
  for (const one of missing) await bringBack(workspace, one);
  // Something that was saved twice goes back to what it was first.
  const old = [...new Map(before.toReversed().map((item) => [keyOf(item), item])).values()];
  const back = await save(workspace, () => ({ change: old.map((item) => changeOf(item, () => item.data, item.status)) }), isUntouched);
  // What was made last goes first. Should it break off, nothing is left without its place.
  const newOnes = created.flatMap((one) => itemOf(workspace, one) ?? []).filter(isUntouched);
  await workspace.remove(newOnes.reverse());
  return { isComplete: missing.length === removed.length && back.after.length === old.length && newOnes.length === created.length };
}
