import { useCallback } from 'react';
import type { AdminItem } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useConfirm, useToast } from '@zero1/ui';
import { useWorkspace } from '../app/context.tsx';
import { useAttempt } from '../app/errors.ts';
import { whereUsed } from '../app/references.ts';
import { nameOf } from '../app/workspace.ts';
import { S } from './strings.ts';
import { UsedList } from './UsedList.tsx';

/** Deletes an item after a question that tells where it is still used. True when it is gone. */
export function useRemove() {
  const { t } = useLocale();
  const workspace = useWorkspace();
  const confirm = useConfirm();
  const attempt = useAttempt();
  const toast = useToast();
  return useCallback(
    async (item: AdminItem): Promise<boolean> => {
      const name = t(nameOf(item.kind, item.data)) || item.id;
      const usersNow = () => whereUsed(workspace.getState(), workspace.engines, item.kind, item.id);
      const isMeant = async (): Promise<boolean> => {
        const users = usersNow();
        const yes = await confirm({
          title: t(S.deleteTitle, { name }),
          message: (
            <>
              <UsedList title={t(S.usedBy)} users={users} />
              {t(S.deleteText)}
            </>
          ),
          confirmLabel: t(S.delete),
          danger: true,
          icon: 'trash',
        });
        if (!yes) return false;
        // Somebody else may have begun to use it. Then it is another question.
        await workspace.load();
        const known = new Set(users.map(({ kind, id }) => `${kind}:${id}`));
        return usersNow().every(({ kind, id }) => known.has(`${kind}:${id}`)) || isMeant();
      };
      const done = await attempt(async () => {
        if (!(await isMeant())) return false;
        await workspace.remove([item]);
        return true;
      });
      if (done) toast.success(t(S.deleted, { name }));
      return done === true;
    },
    [t, workspace, confirm, attempt, toast],
  );
}
