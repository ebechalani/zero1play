import { useState } from 'react';
import type { AdminItem } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog, useToast } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { whereUsed } from '../../app/references.ts';
import { S as K } from '../../parts/strings.ts';
import { UsedList } from '../../parts/UsedList.tsx';
import { changeOf } from '../categories/changes.ts';
import { useChanges } from '../categories/useChanges.ts';
import { S } from './strings.ts';

interface DeleteRewardProps {
  open: boolean;
  item: AdminItem<'reward'>;
  onClose(): void;
  /** It is gone or switched off, and there is nothing left to do on its page. */
  onDone(): void;
}

/** Children may own the reward already. So this offers first to switch it off, which takes it from nobody. */
export function DeleteReward({ open, item, onClose, onDone }: DeleteRewardProps) {
  const { t } = useLocale();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const toast = useToast();
  const { run, isBusy } = useChanges();
  const [isDeleting, setIsDeleting] = useState(false);
  const { enabled } = item.data;
  const name = t(item.data.name) || item.id;
  const users = open ? whereUsed(workspace.getState(), workspace.engines, 'reward', item.id) : [];
  const switchOff = async () => {
    if (await run({ change: [changeOf(item, (data) => ({ ...data, enabled: false }))] }, t(S.turnedOff, { name }))) onDone();
  };
  const remove = async () => {
    setIsDeleting(true);
    const done = await attempt(async () => {
      await workspace.remove([item as AdminItem]);
      return true;
    });
    setIsDeleting(false);
    if (!done) return;
    toast.success(t(K.deleted, { name }));
    onDone();
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      icon="trash"
      tone="coral"
      title={t(K.deleteTitle, { name })}
      footer={
        <>
          {!enabled && (
            <Button data-autofocus onClick={onClose}>
              {t(S.cancel)}
            </Button>
          )}
          <Button variant="danger" loading={isDeleting} onClick={() => void remove()}>
            {t(S.deleteAnyway)}
          </Button>
          {enabled && (
            <Button variant="primary" loading={isBusy} data-autofocus onClick={() => void switchOff()}>
              {t(S.switchOff)}
            </Button>
          )}
        </>
      }
    >
      <p>{t(enabled ? S.deleteText : S.deleteOff)}</p>
      <UsedList title={t(K.usedBy)} users={users} />
    </Dialog>
  );
}
