import { useId, type FormEvent, type ReactNode } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { useT } from '@zero1/i18n';
import { IconButton } from '../actions/IconButton.tsx';
import type { Tone } from '../actions/Badge.tsx';
import { cx } from '../lib/cx.ts';
import { Freeze, useModal } from '../lib/modal.tsx';
import { Words } from '../lib/Words.tsx';
import { S } from '../strings.ts';

export interface DialogProps {
  open: boolean;
  onClose(): void;
  title: string;
  description?: ReactNode;
  icon?: IconName;
  /** Colour behind the icon. */
  tone?: Tone;
  /** Widths of 26, 36, 50 and 68 rem, or the whole window. On a phone every dialog slides up from the bottom. */
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  children?: ReactNode;
  /** Buttons that stay in view while the content scrolls. */
  footer?: ReactNode;
  /** Turns the dialog into a form: Enter and `<Button type="submit">` in the footer call this. */
  onSubmit?(): void;
  /** False when Escape and a click outside must not close it, and there is no close button. */
  dismissible?: boolean;
  /** Leaves out the cross when a button in the footer does the same. Escape still works. */
  hideClose?: boolean;
  className?: string;
}

/** The dialog of the teacher and admin tools. */
export function Dialog(props: DialogProps) {
  const { open, onClose, title, description, icon, tone = 'blue', size = 'md', children, footer, onSubmit, className } = props;
  const { dismissible = true, hideClose = !dismissible } = props;
  const t = useT();
  const id = useId();
  const { mounted, dialogProps } = useModal({ open, onClose, dismissible });
  if (!mounted) return null;

  const Body = onSubmit ? 'form' : 'div';
  const submit = (event: FormEvent) => {
    // A form in a dialog that was opened from another form must not submit both.
    event.stopPropagation();
    event.preventDefault();
    onSubmit?.();
  };
  return (
    <dialog className="z1-modal" aria-labelledby={`${id}-title`} aria-describedby={description ? `${id}-text` : undefined} data-size={size} {...dialogProps}>
      <div className={cx('z1-dialog', className)} data-size={size} tabIndex={-1} inert={!open}>
        <Freeze open={open}>
          <Body className="z1-dialog-form" onSubmit={onSubmit && submit} noValidate={onSubmit && true}>
            <header className="z1-dialog-head" data-plain={hideClose || undefined}>
              {icon && (
                <span className="z1-dialog-icon" data-tone={tone}>
                  <Icon name={icon} />
                </span>
              )}
              <div>
                <h2 id={`${id}-title`}>
                  <Words>{title}</Words>
                </h2>
                {/* A list may be part of it, and a paragraph cannot hold one. */}
                {description && <div id={`${id}-text`}>{description}</div>}
              </div>
            </header>
            {children && <div className="z1-dialog-body">{children}</div>}
            {footer && <footer className="z1-dialog-foot">{footer}</footer>}
          </Body>
          {/* Last, so that the focus starts in the content and not on the way out. */}
          {!hideClose && <IconButton icon="close" label={t(S.close)} className="z1-dialog-close" onClick={onClose} />}
        </Freeze>
      </div>
    </dialog>
  );
}
