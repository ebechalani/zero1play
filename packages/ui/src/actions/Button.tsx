import type { ComponentProps } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { cx } from '../lib/cx.ts';
import { Spinner } from './Spinner.tsx';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';
export type ControlSize = 'sm' | 'md' | 'lg';

interface ButtonLook {
  variant?: ButtonVariant;
  size?: ControlSize;
  icon?: IconName;
  /** Icon after the label, for example a chevron. */
  iconEnd?: IconName;
}

export interface ButtonProps extends ButtonLook, ComponentProps<'button'> {
  /** Shows a spinner in the same space and ignores presses. */
  loading?: boolean;
}

/** The button of the teacher and admin tools. One `primary` per screen; `quiet` for everything that repeats. */
export function Button({ variant = 'secondary', size = 'md', icon, iconEnd, loading = false, className, children, onClick, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={cx('z1-btn', className)}
      data-variant={variant}
      data-size={size}
      aria-busy={loading || undefined}
      onClick={loading ? (event) => event.preventDefault() : onClick}
      {...rest}
    >
      <ButtonContent icon={icon} iconEnd={iconEnd} loading={loading}>
        {children}
      </ButtonContent>
    </button>
  );
}

export interface LinkButtonProps extends Omit<ButtonLook, 'variant'>, ComponentProps<'a'> {
  /** `text` looks like a link in a sentence, the others look like the button of that name. */
  variant?: ButtonVariant | 'text';
}

/** A real link that can look like a button. For going somewhere, not for doing something. */
export function LinkButton({ variant = 'text', size = 'md', icon, iconEnd, className, children, ...rest }: LinkButtonProps) {
  return (
    <a className={cx(variant === 'text' ? 'z1-link' : 'z1-btn', className)} data-variant={variant} data-size={size} {...rest}>
      <ButtonContent icon={icon} iconEnd={iconEnd}>
        {children}
      </ButtonContent>
    </a>
  );
}

function ButtonContent({ icon, iconEnd, loading, children }: Pick<ButtonProps, 'icon' | 'iconEnd' | 'loading' | 'children'>) {
  return (
    <>
      <span className="z1-btn-content">
        {icon && <Icon name={icon} />}
        {children && <span className="z1-btn-label">{children}</span>}
        {iconEnd && <Icon name={iconEnd} />}
      </span>
      {loading && <Spinner className="z1-btn-wait" />}
    </>
  );
}
