import { useId, type ReactNode } from 'react';
import { useT } from '@zero1/i18n';
import { cx } from '../lib/cx.ts';
import { Freeze, useModal } from '../lib/modal.tsx';
import { K } from '../strings.ts';
import { Plate, type PlateProps } from './Plate.tsx';
import { RoundButton } from './ToyButton.tsx';

export interface KidDialogProps {
  open: boolean;
  onClose(): void;
  title: string;
  /** Colour of the title sign. */
  color?: PlateProps['color'];
  /** Somebody who looks over the edge: a mascot or an animal. */
  character?: ReactNode;
  children?: ReactNode;
  /** One to three toy buttons. */
  actions?: ReactNode;
  /** False when the child has to choose one of the actions. Hides the close button. */
  dismissible?: boolean;
  size?: 'md' | 'lg';
  className?: string;
}

/** A big, friendly dialog for children. Mark the most likely button with `data-autofocus`. */
export function KidDialog({ open, onClose, title, color = 'yellow', character, children, actions, dismissible = true, size = 'md', className }: KidDialogProps) {
  const t = useT();
  const id = useId();
  const { mounted, dialogProps } = useModal({ open, onClose, dismissible });
  if (!mounted) return null;
  return (
    <dialog className="z1-modal z1-kid-modal" aria-labelledby={id} {...dialogProps}>
      <div className={cx('z1-kid-dialog', className)} data-size={size} tabIndex={-1} inert={!open}>
        <Freeze open={open}>
          <Plate id={id} level={2} color={color} size="lg" className="z1-kid-title">
            {title}
          </Plate>
          {character && <div className="z1-kid-character">{character}</div>}
          <div className="z1-kid-body">
            {children}
            {actions && <div className="z1-kid-actions">{actions}</div>}
          </div>
          {dismissible && <RoundButton icon="close" label={t(K.close)} color="coral" sound="close" className="z1-kid-close" onClick={onClose} />}
        </Freeze>
      </div>
    </dialog>
  );
}
