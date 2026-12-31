import { useCallback } from 'react';
import type { ItemKind } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useToast } from '@zero1/ui';
import { useWorkspace } from '../app/context.tsx';
import { useAttempt } from '../app/errors.ts';
import { S as L } from '../sections/library/strings.ts';
import { changeItems, undoItems, type Edit } from './change-items.ts';

/** Changes many items, says how many, and offers to take it back. True when it worked. */
export function useChangeItems<K extends ItemKind>(kind: K, message: (count: number) => string) {
  const { t } = useLocale();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const toast = useToast();
  return useCallback(
    async (ids: readonly string[], edit: Edit<K>): Promise<boolean> => {
      const changed = await attempt(() => changeItems(workspace, kind, ids, edit));
      if (!changed) return false;
      const count = changed.after.length;
      if (count === 0) {
        toast.info(t(L.nothingChanged));
        return true;
      }
      const undo = async () => {
        const undone = await attempt(() => undoItems(workspace, kind, changed));
        if (undone) toast.info(t(undone.after.length < count ? L.undonePartly : L.undone));
      };
      toast.success(message(count), { action: { label: t(L.undo), onAction: () => void undo() }, duration: 12_000 });
      return true;
    },
    [t, workspace, kind, attempt, toast, message],
  );
}
