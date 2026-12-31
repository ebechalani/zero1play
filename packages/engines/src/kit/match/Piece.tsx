import type { CSSProperties, ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import { cx } from '@zero1/ui';
import { PIECES } from './drawings.ts';
import './pieces.css';
import type { Side } from './rules.ts';

/** `movable`: it can be chosen. `chosen`: in the hand. `last`: it moved last. `winning`: it hops. */
export type PieceLook = 'idle' | 'movable' | 'chosen' | 'last' | 'winning';

export interface PieceProps {
  side: Side;
  look?: PieceLook;
  /** Pixels. Without it the piece fills the box around it. */
  size?: number;
  /** Only a shadow of itself, for a place where it could go. */
  ghost?: boolean;
  /** Winning pieces hop one after the other: 0 is the first. */
  order?: number;
  /** Something on top of it, such as a crown. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** A piece of a board game. The two sides differ in their shape as well as in their colour. */
export const Piece = ({ side, look = 'idle', size, ghost, order = 0, children, className, style }: PieceProps) => (
  <span
    className={cx('mt-piece', className)}
    data-side={side}
    data-look={look}
    data-ghost={ghost || undefined}
    style={{ width: size, height: size, '--order': order, ...style } as CSSProperties}
    aria-hidden="true"
  >
    <span className="mt-piece-body">
      <Drawing svg={PIECES[side]} className="mt-piece-art" />
      {children && <span className="mt-piece-top">{children}</span>}
    </span>
  </span>
);

/** Shows something about a place of a board. It fills the box around it, which needs a position of its own. `possible`: a move can go here. `last`: somebody moved here. `tip`: a good idea. */
export const PlaceMark = ({ kind }: { kind: 'possible' | 'last' | 'tip' }) => <span className="mt-mark" data-kind={kind} aria-hidden="true" />;
