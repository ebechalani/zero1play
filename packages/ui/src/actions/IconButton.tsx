import type { ComponentProps } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { cx } from '../lib/cx.ts';
import type { Side } from '../lib/Floating.tsx';
import { Tooltip } from '../overlays/Tooltip.tsx';
import type { ButtonVariant, ControlSize } from './Button.tsx';
import { Spinner } from './Spinner.tsx';

export interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children' | 'aria-label'> {
  icon: IconName;
  /** Name of the action. Shown in a tooltip and read by screen readers. */
  label: string;
  variant?: ButtonVariant;
  size?: ControlSize;
  /** Makes it a switch, for example for the grid or list view. */
  pressed?: boolean;
  loading?: boolean;
  /** Keyboard shortcut shown in the tooltip, such as `Ctrl+Z`. */
  keys?: string;
  tooltipSide?: Side;
}

/** A button with only an icon. Its name appears in a tooltip. */
export function IconButton({ icon, label, variant = 'quiet', size = 'md', pressed, loading = false, keys, tooltipSide, className, onClick, ...rest }: IconButtonProps) {
  return (
    <Tooltip label={label} keys={keys} side={tooltipSide} names>
      <button
        type="button"
        aria-label={label}
        className={cx('z1-btn z1-btn-icon', className)}
        data-variant={variant}
        data-size={size}
        aria-pressed={pressed}
        aria-busy={loading || undefined}
        onClick={loading ? (event) => event.preventDefault() : onClick}
        {...rest}
      >
        {loading ? <Spinner /> : <Icon name={icon} />}
      </button>
    </Tooltip>
  );
}
