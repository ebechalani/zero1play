import { useCallback } from 'react';
import type { AdminItem } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useConfirm, useToast } from '@zero1/ui';
import { useWorkspace } from '../app/context.tsx';
import { useAttempt } from '../app/errors.ts';
import { whereUsed } from '../app/references.ts';
import { nameOf } from '../app/workspace.ts';
import { KINDS, P, S } from './strings.ts';

const SHOWN = 6;

/** Deletes an item after a question that tells where it is still used. True when it is gone. */
export function useRemove() {
  const { t, tn } = useLocale();
  const workspace = useWorkspace();
  const confirm = useConfirm();
  const attempt = useAttempt();
  const toast = useToast();
  return useCallback(
    async (item: AdminItem): Promise<boolean> => {
      const name = t(nameOf(item.kind, item.data)) || item.id;
      const users = whereUsed(workspace.getState(), workspace.engines, item.kind, item.id);
      const yes = await confirm({
        title: t(S.deleteTitle, { name }),
        message: (
          <>
            {users.length > 0 && (
              <>
                <strong>{t(S.usedBy)}</strong>
                <ul className="used-list">
                  {users.slice(0, SHOWN).map((user) => (
                    <li key={`${user.kind}:${user.id}`}>
                      {t(nameOf(user.kind, user.data)) || user.id} <small>({t(KINDS[user.kind])})</small>
                    </li>
                  ))}
                  {users.length > SHOWN && <li>{tn(P.more, users.length - SHOWN)}</li>}
                </ul>
              </>
            )}
            {t(S.deleteText)}
          </>
        ),
        confirmLabel: t(S.delete),
        danger: true,
        icon: 'trash',
      });
      if (!yes) return false;
      const done = await attempt(async () => {
        await workspace.remove([item]);
        return true;
      });
      if (done) toast.success(t(S.deleted, { name }));
      return done === true;
    },
    [t, tn, workspace, confirm, attempt, toast],
  );
}
