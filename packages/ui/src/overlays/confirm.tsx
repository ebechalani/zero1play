import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import type { IconName } from '@zero1/art';
import { useT } from '@zero1/i18n';
import { Button } from '../actions/Button.tsx';
import { S } from '../strings.ts';
import { Dialog } from './Dialog.tsx';

export interface ConfirmOptions {
  /** A question: "Delete this activity?" */
  title: string;
  /** What will happen, in a sentence. */
  message?: ReactNode;
  /** The verb of the question: "Delete". */
  confirmLabel?: string;
  cancelLabel?: string;
  /** For things that cannot be undone. The safe button then has the focus. */
  danger?: boolean;
  icon?: IconName;
}
export type Confirm = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Confirm | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [{ title, message, confirmLabel, cancelLabel, danger = false, icon }, setQuestion] = useState<ConfirmOptions>({ title: '' });
  const [asked, setAsked] = useState(0);
  const reply = useRef<(yes: boolean) => void>(null);

  const answer = useCallback((yes: boolean) => {
    reply.current?.(yes);
    reply.current = null;
    setOpen(false);
  }, []);
  const confirm = useCallback<Confirm>(
    (options) => {
      // A new question replaces one that is still open.
      answer(false);
      return new Promise((resolve) => {
        reply.current = resolve;
        setQuestion(options);
        setAsked((count) => count + 1);
        setOpen(true);
      });
    },
    [answer],
  );

  return (
    <ConfirmContext value={confirm}>
      {children}
      <Dialog
        // A new dialog for every question, so that the focus always starts on the right button.
        key={asked}
        open={open}
        onClose={() => answer(false)}
        size="sm"
        hideClose
        title={title}
        description={message}
        icon={icon ?? (danger ? 'warning' : 'help')}
        tone={danger ? 'coral' : 'blue'}
        footer={
          <>
            <Button onClick={() => answer(false)} data-autofocus={danger || undefined}>
              {cancelLabel ?? t(S.cancel)}
            </Button>
            <Button variant={danger ? 'danger' : 'primary'} onClick={() => answer(true)} data-autofocus={!danger || undefined}>
              {confirmLabel ?? t(S.confirm)}
            </Button>
          </>
        }
      />
    </ConfirmContext>
  );
}

/** Asks before something important happens: `if (await confirm({ title, danger: true })) remove();` */
export function useConfirm(): Confirm {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm needs a <UiProvider> around the app');
  return confirm;
}
