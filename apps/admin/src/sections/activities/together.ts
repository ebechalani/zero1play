// Changing several items at once, without ever writing over the work of somebody else.
import { useCallback } from 'react';
import { AdminError, type AdminItem, type ItemKind, type SaveInput } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useToast } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import type { Workspace } from '../../app/workspace.ts';
import { S as L } from '../library/strings.ts';

type Content<K extends ItemKind> = Pick<AdminItem<K>, 'data' | 'status' | 'inCore'>;
/** What becomes of an item. It may be asked again for a newer version, so it changes only what was meant. */
export type Edit<K extends ItemKind> = (item: AdminItem<K>) => Content<K>;

const contentOf = <K extends ItemKind>({ data, status, inCore }: Content<K>): Content<K> => ({ data, status, inCore });
const same = <K extends ItemKind>(a: Content<K>, b: Content<K>) => a === b || JSON.stringify(contentOf(a)) === JSON.stringify(contentOf(b));

/** The server takes this many at once, all or nothing. */
const AT_ONCE = 1000;

/** Saves the change of every item that still exists. Returns the new versions of those that really became different. */
export async function changeItems<K extends ItemKind>(workspace: Workspace, kind: K, ids: readonly string[], edit: Edit<K>): Promise<AdminItem<K>[]> {
  const inputs = (part: readonly string[]) =>
    part.flatMap((id): SaveInput[] => {
      const item = workspace.item(kind, id);
      const next = item && edit(item);
      return !item || !next || same(next, item) ? [] : [{ kind, id, ...contentOf(next), baseVersion: item.version } as SaveInput];
    });
  const saved: AdminItem<K>[] = [];
  for (let from = 0; from < ids.length; from += AT_ONCE) {
    const part = ids.slice(from, from + AT_ONCE);
    try {
      saved.push(...((await workspace.saveMany(inputs(part))) as AdminItem<K>[]));
    } catch (error) {
      if (!(error instanceof AdminError) || error.code !== 'conflict') throw error;
      // Somebody was faster. The same change goes on top of their version.
      await workspace.load();
      saved.push(...((await workspace.saveMany(inputs(part))) as AdminItem<K>[]));
    }
  }
  return saved;
}

/** Changes several items, says how many, and offers to take it back. True when it worked. */
export function useChangeItems<K extends ItemKind>(kind: K, message: (count: number) => string) {
  const { t } = useLocale();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const toast = useToast();
  return useCallback(
    async (ids: readonly string[], edit: Edit<K>): Promise<boolean> => {
      const old = new Map(ids.flatMap((id) => workspace.item(kind, id) ?? []).map((item) => [item.id, item]));
      const saved = await attempt(() => changeItems(workspace, kind, ids, edit));
      if (!saved) return false;
      if (saved.length === 0) {
        toast.info(t(L.nothingChanged));
        return true;
      }
      const made = new Map(saved.map(({ id, version }) => [id, version]));
      const undo = async () => {
        // What was changed again since then stays as it is.
        const undone = await attempt(() => changeItems(workspace, kind, [...made.keys()], (item) => (item.version === made.get(item.id) ? old.get(item.id)! : item)));
        if (undone) toast.info(t(undone.length < saved.length ? L.undonePartly : L.undone));
      };
      toast.success(message(saved.length), { action: { label: t(L.undo), onAction: () => void undo() }, duration: 12_000 });
      return true;
    },
    [t, workspace, kind, attempt, toast, message],
  );
}
