import type { ItemKind } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog } from '@zero1/ui';
import { S } from './strings.ts';
import type { Draft } from './useDraft.ts';

interface ConflictDialogProps<K extends ItemKind> {
  draft: Draft<K>;
  onTheirs?(): void;
}

/** Somebody else was faster: they have saved a newer version, or deleted it. Asks what counts. */
export function ConflictDialog<K extends ItemKind>({ draft: { saved, conflict, resolve }, onTheirs = () => void resolve('theirs') }: ConflictDialogProps<K>) {
  const { t } = useLocale();
  return (
    <Dialog
      open={conflict}
      onClose={onTheirs}
      dismissible={false}
      size="sm"
      icon="warning"
      tone="yellow"
      title={t(saved ? S.conflictTitle : S.goneTitle)}
      description={saved ? t(S.conflictText, { who: saved.updatedBy }) : t(S.goneText)}
      footer={
        <>
          <Button onClick={onTheirs}>{t(saved ? S.keepTheirs : S.leaveGone)}</Button>
          <Button variant="primary" onClick={() => void resolve('mine')}>
            {t(S.keepMine)}
          </Button>
        </>
      }
    />
  );
}
