import { useState } from 'react';
import { useT } from '@zero1/i18n';
import { Button, Dialog, SelectField, type SelectOption } from '@zero1/ui';
import { S } from './strings.ts';

interface GoesDialogProps {
  title: string;
  /** What belongs to it at the moment. */
  text: string;
  label: string;
  options: readonly SelectOption[];
  confirmLabel: string;
  /** Nothing is deleted, things only move. */
  isMove?: boolean;
  onGo(home: string): void;
  onClose(): void;
}

/** Things need a new place, mostly because the old one goes away. Exists as long as it is open. */
export function GoesDialog({ title, text, label, options, confirmLabel, isMove = false, onGo, onClose }: GoesDialogProps) {
  const t = useT();
  const [home, setHome] = useState(options[0]?.value ?? '');
  return (
    <Dialog
      open
      onClose={onClose}
      onSubmit={() => onGo(home)}
      size="sm"
      icon={isMove ? 'category' : 'trash'}
      tone={isMove ? 'blue' : 'coral'}
      title={title}
      description={text}
      footer={
        <>
          <Button onClick={onClose}>{t(S.cancel)}</Button>
          <Button type="submit" variant={isMove ? 'primary' : 'danger'} disabled={options.length === 0}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <SelectField label={label} value={home} onChange={setHome} options={options} />
    </Dialog>
  );
}
