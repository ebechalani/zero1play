import type { ReactNode } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { cx } from '../lib/cx.ts';

export type Tone = 'neutral' | 'blue' | 'turquoise' | 'leaf' | 'yellow' | 'orange' | 'coral' | 'pink' | 'purple';

export interface BadgeProps {
  children: ReactNode;
  tone?: Tone;
  icon?: IconName;
  /** A dot in the tone's colour, for a state such as "published". */
  dot?: boolean;
  className?: string;
}

/** A small label with a state or a number. */
export function Badge({ children, tone = 'neutral', icon, dot = false, className }: BadgeProps) {
  return (
    <span className={cx('z1-badge', className)} data-tone={tone}>
      {dot && <span className="z1-dot" />}
      {icon && <Icon name={icon} />}
      {children}
    </span>
  );
}
