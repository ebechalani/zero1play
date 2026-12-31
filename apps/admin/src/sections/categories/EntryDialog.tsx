import { useEffect, useRef, useState, type ReactNode } from 'react';
import { newId, type LocalizedText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog, LocalizedField, type DialogProps } from '@zero1/ui';
import { S as K } from '../../parts/strings.ts';
import { S } from './strings.ts';

interface EntryDialogProps extends Pick<DialogProps, 'title' | 'icon'> {
  kind: 'tag' | 'skill';
  name: LocalizedText;
  help?: string;
  /** Something about these names that has to be settled first. */
  problemWith?(name: LocalizedText): string | undefined;
  children?: ReactNode;
  /** Tells whether it is saved. Something new gets this id, also when it is tried again: if only the answer got lost, there are not two of them. */
  onSave(name: LocalizedText, id: string): Promise<boolean>;
  onDelete?(): void;
  onClose(): void;
}

/** A small thing with names in three languages: a tag or a skill. Exists as long as it is open. */
export function EntryDialog({ kind, title, icon, name: before, help, problemWith, children, onSave, onDelete, onClose }: EntryDialogProps) {
  const { t } = useLocale();
  const [name, setName] = useState(before);
  const [id] = useState(() => newId(kind));
  const [isSaving, setIsSaving] = useState(false);
  const isOpen = useRef(true);
  useEffect(() => {
    isOpen.current = true;
    return () => void (isOpen.current = false);
  }, []);
  const problem = problemWith?.(name);
  const isEmpty = !t(name).trim();
  /** What was written stays here until it is really saved. */
  const save = async () => {
    if (isEmpty || problem || isSaving) return;
    setIsSaving(true);
    const isSaved = await onSave(name, id);
    if (!isOpen.current) return;
    setIsSaving(false);
    if (isSaved) onClose();
  };
  return (
    <Dialog
      open
      onClose={onClose}
      onSubmit={() => void save()}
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
          <Button type="submit" variant="primary" disabled={isEmpty || problem !== undefined} loading={isSaving}>
            {t(K.save)}
          </Button>
        </>
      }
    >
      <div className="entry">
        <LocalizedField label={t(S.names)} layout="stack" value={name} onChange={(next) => isSaving || setName(next)} error={problem} help={help} />
        {children}
      </div>
    </Dialog>
  );
}
