import { useState, type ReactNode } from 'react';
import type { LocalizedText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog, LocalizedField, type DialogProps } from '@zero1/ui';
import { S as K } from '../../parts/strings.ts';
import { S } from './strings.ts';

interface EntryDialogProps extends Pick<DialogProps, 'title' | 'icon'> {
  name: LocalizedText;
  help?: string;
  /** Something about these names that has to be settled first. */
  problemWith?(name: LocalizedText): string | undefined;
  children?: ReactNode;
  onSave(name: LocalizedText): void;
  onDelete?(): void;
  onClose(): void;
}

/** A small thing with names in three languages: a tag or a skill. Exists as long as it is open. */
export function EntryDialog({ title, icon, name: before, help, problemWith, children, onSave, onDelete, onClose }: EntryDialogProps) {
  const { t } = useLocale();
  const [name, setName] = useState(before);
  const problem = problemWith?.(name);
  const isEmpty = !t(name).trim();
  return (
    <Dialog
      open
      onClose={onClose}
      onSubmit={() => !isEmpty && !problem && onSave(name)}
      size="sm"
      icon={icon}
      title={title}
      footer={
        <>
          {onDelete && (
            <Button variant="quiet" icon="trash" className="entry-delete" onClick={onDelete}>
              {t(K.delete)}
            </Button>
          )}
          <Button onClick={onClose}>{t(S.cancel)}</Button>
          <Button type="submit" variant="primary" disabled={isEmpty || problem !== undefined}>
            {t(K.save)}
          </Button>
        </>
      }
    >
      <div className="entry">
        <LocalizedField label={t(S.names)} layout="stack" value={name} onChange={setName} error={problem} help={help} />
        {children}
      </div>
    </Dialog>
  );
}
