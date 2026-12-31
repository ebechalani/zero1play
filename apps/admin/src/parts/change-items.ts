// Changing many items at once, without ever writing over the work of somebody else.
import type { AdminItem, ItemKind, SaveInput } from '@zero1/core';
import type { Workspace } from '../app/workspace.ts';

export type Content<K extends ItemKind> = Pick<AdminItem<K>, 'data' | 'status' | 'inCore'>;
/** What becomes of an item. It may be asked again for a newer version, so it changes only what was meant. */
export type Edit<K extends ItemKind> = (item: AdminItem<K>) => Content<K>;

const contentOf = <K extends ItemKind>({ data, status, inCore }: Content<K>): Content<K> => ({ data, status, inCore });
const same = <K extends ItemKind>(a: Content<K>, b: Content<K>) => a === b || JSON.stringify(contentOf(a)) === JSON.stringify(contentOf(b));

/** The server takes this many at once, all or nothing. */
const AT_ONCE = 1000;

/** The items that really became different, as they were just before and as they are now. */
export interface Changed<K extends ItemKind> {
  before: readonly AdminItem<K>[];
  after: readonly AdminItem<K>[];
}

/** Saves the change of every item that still exists. */
export async function changeItems<K extends ItemKind>(workspace: Workspace, kind: K, ids: readonly string[], edit: Edit<K>): Promise<Changed<K>> {
  const [before, after]: AdminItem<K>[][] = [[], []];
  for (let from = 0; from < ids.length; from += AT_ONCE) {
    const part = ids.slice(from, from + AT_ONCE);
    let old: AdminItem<K>[] = [];
    const saved = await workspace.change(() => {
      const next = part
        .flatMap((id) => workspace.item(kind, id) ?? [])
        .map((item) => ({ item, content: edit(item) }))
        .filter(({ item, content }) => !same(content, item));
      // Noted only now: somebody else may have changed them since the button was pressed, and that has to stay when this goes back.
      old = next.map(({ item }) => item);
      return next.map(({ item, content }) => ({ kind, id: item.id, ...contentOf(content), baseVersion: item.version }) as SaveInput);
    });
    before.push(...old);
    after.push(...(saved as AdminItem<K>[]));
  }
  return { before, after };
}

/** Brings back what items were before, unless they were changed again since then. */
export function undoItems<K extends ItemKind>(workspace: Workspace, kind: K, { before, after }: Changed<K>): Promise<Changed<K>> {
  const old = new Map(before.map((item) => [item.id, item]));
  const made = new Map(after.map((item) => [item.id, item.version]));
  return changeItems(workspace, kind, [...made.keys()], (item) => (item.version === made.get(item.id) ? old.get(item.id)! : item));
}
