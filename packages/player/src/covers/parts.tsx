import type { CSSProperties, ReactNode } from 'react';
import type { IconName } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { cx } from '@zero1/ui';

/** What a kind of game shows of itself: its sign, and what stands in front of the scene of a cover. */
export interface EngineCover {
  icon: IconName;
  Cover(props: CoverProps): ReactNode;
}

export interface CoverProps {
  config: Record<string, any>;
  /** The pictures of this game, in the order in which it names them. Some games have none. */
  pictures: Resource[];
  /** Draws a picture, or its shadow. */
  show(resource: Resource | undefined, silhouette?: boolean): ReactNode;
}

/** Stands on the covers of games where the child's own companion plays along. */
export const CORE_CHARACTER = 'zero';

const style = (values: Record<string, string>) => values as CSSProperties;

export const Tile = ({ children, tilt = 0, className }: { children?: ReactNode; tilt?: number; className?: string }) => (
  <span className={cx('z1-cover-tile', className)} style={style({ '--tilt': `${tilt}deg` })}>
    {children}
  </span>
);

/** A picture without a tile behind it. */
export const Thing = ({ children }: { children: ReactNode }) => <span className="z1-cover-thing">{children}</span>;

/** A place that is still empty, or holds what belongs there. */
export const Hole = ({ children, className }: { children?: ReactNode; className?: string }) => <span className={cx('z1-cover-hole', className)}>{children}</span>;

export const Basket = ({ children, color }: { children: ReactNode; color?: string }) => (
  <span className="z1-cover-basket" style={color ? style({ '--basket': color }) : undefined}>
    {children}
  </span>
);

/** Lines stand for any written word. */
export const Words = () => (
  <span className="z1-cover-text">
    <i />
    <i />
  </span>
);

/** The same picture several times. In a group that is leaving, the last one is on its way out. */
export const Group = ({ count, leaving, children }: { count: number; leaving?: boolean; children: ReactNode }) => (
  <span className="z1-cover-group" data-count={count} data-leaving={leaving || undefined}>
    {Array.from({ length: count }, (_, i) => (
      <span key={i}>{children}</span>
    ))}
  </span>
);

/**
 * A drawing of its own, for games that are not about pictures: a board with its pieces, a keyboard, a
 * maze. It fills the cover. The middle of 120 × 80 is always visible, the edges can be cut off.
 */
export const Scene = ({ children }: { children: ReactNode }) => (
  <svg className="z1-cover-drawing" viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {children}
  </svg>
);
