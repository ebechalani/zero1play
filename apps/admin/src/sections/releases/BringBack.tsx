import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useLocale } from '@zero1/i18n';
import { Button, useToast, type ButtonProps } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { editorPath } from '../../app/nav.ts';
import { bringBack, type DeletedItem } from './deleted.ts';
import { R } from './strings.ts';

interface BringBackProps extends Pick<ButtonProps, 'variant'> {
  item: DeletedItem;
  name: string;
  /** Afterwards, however it ended. */
  onDone?(): void;
}

/** Brings back what was deleted, just as it was. */
export function BringBack({ item, name, variant, onDone }: BringBackProps) {
  const { t } = useLocale();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const navigate = useNavigate();
  const toast = useToast();
  const [isBusy, setIsBusy] = useState(false);

  const run = async () => {
    setIsBusy(true);
    const back = await attempt(() => bringBack(workspace, item));
    setIsBusy(false);
    onDone?.();
    if (back) toast.success(t(R.isBack, { name }), { action: { label: t(R.open), onAction: () => void navigate(editorPath(item.kind, item.id)) } });
  };
  return (
    <Button size="sm" variant={variant} icon="undo" loading={isBusy} onClick={() => void run()}>
      {t(R.bringBack)}
    </Button>
  );
}
