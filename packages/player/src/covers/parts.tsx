import type { CSSProperties, ReactNode } from 'react';
import type { IconName } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { UNKNOWN } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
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

const style = (values: Record<string, string | number>) => values as CSSProperties;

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
 * maze. It fills the cover. The middle of 120 × 80 is always visible, the edges can be cut off: a card shows
 * nearly all of it, the round window of an island only an upright oval, 60 wide and 72 high, and its play
 * button lies over the lower right. What the game is about belongs there, or `Look` brings it there.
 */
export const Scene = ({ children }: { children: ReactNode }) => (
  <svg className="z1-cover-drawing" viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {children}
  </svg>
);

/** A picture of the library in front of a `Scene`, around a point of the drawing and measured like it. It keeps its place in every box. */
export const At = ({ x, y, size = 0, width = size, height = size, tilt = 0, children }: { x: number; y: number; size?: number; width?: number; height?: number; tilt?: number; children: ReactNode }) => (
  <span className="z1-cover-at" style={style({ '--x': x, '--y': y, '--width': width, '--height': height, '--tilt': `${tilt}deg` })}>
    {children}
  </span>
);

/** Size and base line of the Arabic letters that are wider or reach deeper than the others. */
const DEEP: Record<string, [size: number, base: number]> = { م: [17, 1.4], س: [12.5, 2] };

/** An Arabic letter around 0, 0, in the place of a Latin one that is drawn with lines. The covers of letter games show what the child will read. */
export function ArabicLetter({ children, color }: { children: string; color: string }) {
  const [size, base] = DEEP[children] ?? [17, 4.8];
  return (
    <text y={base} textAnchor="middle" fontSize={size} fontWeight="600" fontFamily="var(--font-display)" fill={color}>
      {children}
    </text>
  );
}

/** The sign of a question. */
export const useQuestionMark = () => useLocale().t(UNKNOWN);
/** The same sign, drawn with lines around `x`. In Arabic it looks the other way. */
export const Asking = ({ x = 0, children }: { x?: number; children: ReactNode }) => <g transform={useLocale().lang === 'ar' ? `translate(${2 * x} 0) scale(-1 1)` : undefined}>{children}</g>;

/**
 * Where a round window looks, when what the game is about is wider than the middle of a `Scene` or lies beside it:
 * the point that comes to the middle, and how many units of the drawing are seen around it. Cards stay as they are.
 */
export const Look = ({ x = 60, y = 40, width = 60, children }: { x?: number; y?: number; width?: number; children: ReactNode }) => (
  <span className="z1-cover-look" style={style({ '--x': x, '--y': y, '--zoom': 60 / width })}>
    {children}
  </span>
);
