import type { ReactNode } from 'react';
import { cx } from '../lib/cx.ts';
import { Words } from '../lib/Words.tsx';
import type { ToyColor } from './ToyButton.tsx';

export interface PlateProps {
  children: ReactNode;
  color?: ToyColor | 'wood';
  size?: 'md' | 'lg' | 'xl';
  /** Heading level. Leave it out when the text is not a heading. */
  level?: 1 | 2 | 3;
  id?: string;
  className?: string;
}

/** A sign with a title: the name of a world, of a game, of a dialog. Two Zeros hold it in place. */
export function Plate({ children, color = 'wood', size = 'lg', level, id, className }: PlateProps) {
  const Tag = level ? (`h${level}` as const) : 'div';
  return (
    <Tag id={id} className={cx('z1-paint z1-plate', className)} data-paint={color} data-size={size}>
      <span>
        <Words>{children}</Words>
      </span>
    </Tag>
  );
}
