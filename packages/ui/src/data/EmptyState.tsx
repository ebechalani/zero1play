import type { ReactNode } from 'react';
import { cx } from '../lib/cx.ts';

export interface EmptyStateProps {
  /** A mascot or a drawing, about 160 pixels high. */
  illustration?: ReactNode;
  title: string;
  /** What belongs here and how to add the first one. */
  text?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** What people see before there is anything to see. */
export function EmptyState({ illustration, title, text, action, className }: EmptyStateProps) {
  return (
    <div className={cx('z1-empty', className)}>
      {illustration && <div className="z1-empty-art">{illustration}</div>}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action && <div className="z1-empty-action">{action}</div>}
    </div>
  );
}
