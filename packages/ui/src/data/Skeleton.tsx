import type { CSSProperties } from 'react';
import { cx } from '../lib/cx.ts';

export interface SkeletonProps {
  /** A line of text, a circle, or a block that takes the size of `className`. */
  shape?: 'text' | 'circle' | 'block';
  /** Number of text lines. The last one is shorter. */
  lines?: number;
  className?: string;
  style?: CSSProperties;
}

/** Holds the place of something that is still loading, so nothing jumps when it arrives. */
export function Skeleton({ shape = 'text', lines = 1, className, style }: SkeletonProps) {
  if (shape === 'text' && lines > 1) {
    return (
      <span aria-hidden className={cx('z1-skeleton-lines', className)} style={style}>
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} className="z1-skeleton" data-shape="text" />
        ))}
      </span>
    );
  }
  return <span aria-hidden className={cx('z1-skeleton', className)} data-shape={shape} style={style} />;
}
