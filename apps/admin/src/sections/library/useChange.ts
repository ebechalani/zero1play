import { useCallback } from 'react';
import { useLocale } from '@zero1/i18n';
import { useToast } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { changeThings, thingsOf, undoChange, type Change } from './save.ts';
import { P, S } from './strings.ts';

/** Changes many things, says how many, and offers to take it back. True when it worked. */
export function useChange() {
  const { t, tn } = useLocale();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const toast = useToast();
  return useCallback(
    async (ids: readonly string[], change: Change): Promise<boolean> => {
      const before = thingsOf(workspace, ids);
      const after = await attempt(() => changeThings(workspace, ids, change));
      if (!after) return false;
      if (after.length === 0) {
        toast.info(t(S.nothingChanged));
        return true;
      }
      const onAction = async () => {
        const undone = await attempt(() => undoChange(workspace, before, after));
        if (undone) toast.info(t(undone.length < after.length ? S.undonePartly : S.undone));
      };
      toast.success(tn(P.changed, after.length), { action: { label: t(S.undo), onAction: () => void onAction() }, duration: 12_000 });
      return true;
    },
    [t, tn, workspace, attempt, toast],
  );
}
