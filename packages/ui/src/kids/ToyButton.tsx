import type { ComponentProps, MouseEvent } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { Spinner } from '../actions/Spinner.tsx';
import { cx } from '../lib/cx.ts';
import { useSoundFeedback, type FeedbackSound } from '../lib/SoundFeedback.tsx';

/** Vinyl colours. Blue and purple carry white letters, all the others ink, so every label is easy to read. */
export type ToyColor = 'blue' | 'turquoise' | 'yellow' | 'coral' | 'purple' | 'leaf' | 'orange' | 'pink' | 'white';
/** Height of the cap: 56, 72 or 96 pixels. The lip below it is extra. */
export type ToySize = 'md' | 'lg' | 'xl';

interface ToyProps extends Omit<ComponentProps<'button'>, 'color'> {
  color?: ToyColor;
  size?: ToySize;
  /** Makes it a switch that stays down while it is on. */
  pressed?: boolean;
  /** Shows that something is on its way. The button ignores presses meanwhile. */
  loading?: boolean;
  /** Sound for a press, or null for none. */
  sound?: FeedbackSound | null;
}

export interface ToyButtonProps extends ToyProps {
  icon?: IconName;
  /** Icon after the label, for example an arrow. */
  iconEnd?: IconName;
}

export interface RoundButtonProps extends Omit<ToyProps, 'children' | 'aria-label'> {
  icon: IconName;
  /** What the button does, for children who listen to the screen. */
  label: string;
}

/** The big button for children: a vinyl capsule on a base, pressed down for real. */
export function ToyButton({ icon, iconEnd, children, ...rest }: ToyButtonProps) {
  return (
    <Toy {...rest}>
      {icon && <Icon name={icon} />}
      {children && <span>{children}</span>}
      {iconEnd && <Icon name={iconEnd} />}
    </Toy>
  );
}

/** A toy button with only an icon. */
export function RoundButton({ icon, label, className, ...rest }: RoundButtonProps) {
  return (
    <Toy aria-label={label} className={cx('z1-toy-round', className)} {...rest}>
      <Icon name={icon} />
    </Toy>
  );
}

function Toy({ color = 'blue', size = 'md', pressed, loading = false, sound = 'tap', className, onClick, children, ...rest }: ToyProps) {
  const feedback = useSoundFeedback();
  const press = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading) return event.preventDefault();
    if (sound) feedback?.(sound);
    onClick?.(event);
  };
  return (
    <button
      type="button"
      className={cx('z1-paint z1-toy', className)}
      data-paint={color}
      data-size={size}
      aria-pressed={pressed}
      aria-busy={loading || undefined}
      onClick={press}
      {...rest}
    >
      <span className="z1-toy-cap">
        <span className="z1-toy-content">{children}</span>
        {loading && <Spinner className="z1-toy-wait" />}
      </span>
    </button>
  );
}
