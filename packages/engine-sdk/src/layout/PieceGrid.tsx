import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cx } from '@zero1/ui';
import { useReducedMotion } from '../shared/motion.ts';
import { useStageSize } from '../shared/useStageSize.ts';
import { walkWithArrows } from './arrows.ts';
import { fitGrid, gridWidth, type FitOptions, type Grid } from './fitGrid.ts';
import './layout.css';

export interface PieceGridProps {
  /** The arrangement, from `fitGrid` or `StageLayout`. */
  grid: Grid;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** Lays pieces out in centred rows and tells them their size. They pop up one after the other when the round begins, and arrow keys walk over them. */
export function PieceGrid({ grid, className, style, children }: PieceGridProps) {
  const ref = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion();
  const animate = useRef(!calm);
  useLayoutEffect(() => {
    if (!animate.current) return;
    animate.current = false;
    const speed = Number(getComputedStyle(ref.current!).getPropertyValue('--z1-speed')) || 1;
    [...ref.current!.children].forEach((child, i) =>
      // Nobody touches a piece that cannot be seen yet: a second tap on the button before belongs to that button.
      child.animate([{ opacity: 0, transform: 'scale(0.6) translateY(12%)', pointerEvents: 'none' }, { opacity: 1, offset: 0.5 }, { transform: 'none' }], {
        duration: 340 / speed,
        delay: (Math.min(i, 14) * 38) / speed,
        easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)',
        fill: 'backwards',
      }),
    );
  }, []);
  return (
    <div
      ref={ref}
      onKeyDown={walkWithArrows}
      className={cx('z1-fit', className)}
      style={{ '--piece-w': `${grid.width}px`, '--piece-h': `${grid.height}px`, gap: grid.gap, width: gridWidth(grid) + 0.5, ...style } as CSSProperties}
    >
      {children}
    </div>
  );
}

export interface FitPiecesProps extends Omit<FitOptions, 'width' | 'height'>, Omit<PieceGridProps, 'grid'> {}

/**
 * Fills the box around it with pieces that are as big as possible. `count` may be
 * higher than the number of children: then there is already room for what will come,
 * and nothing shrinks when it does.
 */
export function FitPieces({ count, gap = 8, aspect, max, cols, ...rest }: FitPiecesProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(ref);
  const grid = fitGrid({ count, width, height, gap, aspect, max, cols });
  return (
    <div ref={ref} className="z1-fit-room">
      {grid.width > 0 && <PieceGrid grid={grid} {...rest} />}
    </div>
  );
}

/** An empty place of the size of a piece. It keeps the others where they are when one has gone. */
export function PieceGap() {
  return <span className="z1-fit-gap" aria-hidden />;
}
