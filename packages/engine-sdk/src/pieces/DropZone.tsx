import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { cx } from '@zero1/ui';
import { DropTarget, useIsAsking, useTargetView, type TargetOptions } from '../drag/DropTarget.tsx';
import { FitText } from '../shared/FitText.tsx';
import { paintProps, type Paint } from './paint.ts';
import { sizeStyle, type TileProps } from './Tile.tsx';
import './pieces.css';

/** Length of the outline, measured in its pattern of One and Zero: a whole number of them, so that no seam can be seen. */
const OUTLINE = 17 * 4.3;

export interface DropZoneProps extends TargetOptions {
  /** A `slot` has the size of one piece and keeps it. A `basket` is a tray for many, as big as its cell. */
  kind?: 'slot' | 'basket';
  /** The piece that belongs here is here, and the outline is no longer needed. */
  filled?: boolean;
  /** Points out that this is the place to look at. */
  hint?: boolean;
  /** Colour of a basket. */
  paint?: Paint;
  /**
   * Its name: words, or a `Picture` with words. A basket has it on its rim. A slot has it
   * below, and the pieces in it leave room: give such a slot an `aspect` of about 0.8.
   */
  title?: ReactNode;
  size?: TileProps['size'];
  className?: string;
  style?: CSSProperties;
  /** Whatever lies in it. In a slot everything shares the middle: first a shadow, then the piece on top. */
  children?: ReactNode;
}

/** A place where pieces belong. It shows when something may be put here, and when it would be caught. */
export function DropZone({ kind = 'slot', filled = false, hint = false, paint = 'blue', title, size, className, style, children, ...target }: DropZoneProps) {
  const view = useTargetView(target.id);
  const asking = useIsAsking();
  const color = paintProps(paint);
  return (
    <DropTarget
      {...target}
      {...color}
      className={cx('z1-paint z1-zone', className)}
      style={{ ...color.style, ...sizeStyle(size), ...style }}
      data-kind={kind}
      data-filled={filled || undefined}
      data-hint={hint || undefined}
    >
      <span className="z1-zone-ground">
        <svg className="z1-zone-line" aria-hidden>
          <rect className="z1-zone-dashes" width="100%" height="100%" pathLength={OUTLINE} />
          <rect className="z1-zone-solid" width="100%" height="100%" />
        </svg>
      </span>
      {title && <span className="z1-zone-title">{kind === 'slot' && typeof title === 'string' ? <FitText>{title}</FitText> : title}</span>}
      <div className="z1-zone-content">{children}</div>
      {hint ? <Icon name="hint" className="z1-zone-sign" /> : asking && view !== 'idle' && <Icon name="arrow-down" className="z1-zone-sign" />}
    </DropTarget>
  );
}
