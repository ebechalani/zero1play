import type { CSSProperties, ReactNode } from 'react';
import { cx } from '@zero1/ui';
import './pieces.css';

export interface CaptionProps {
  children: ReactNode;
  /** `md` below pieces, `lg` for the name of a basket or a word to read. */
  size?: 'md' | 'lg';
  className?: string;
  style?: CSSProperties;
}

/** A word below a picture, on a label that can be read on every background. */
export function Caption({ children, size = 'md', className, style }: CaptionProps) {
  return (
    <span className={cx('z1-caption', className)} data-size={size} style={style}>
      {children}
    </span>
  );
}
