import { useRef, type CSSProperties, type ReactNode } from 'react';
import { cx } from '@zero1/ui';
import { useStageSize, type Size } from '../shared/useStageSize.ts';
import type { StageEnv } from '../types.ts';
import { walkWithArrows } from './arrows.ts';
import { planStage, type Grid, type Pieces, type StageRoom } from './fitGrid.ts';
import './layout.css';
import { PieceGrid } from './PieceGrid.tsx';

/** One half of a stage. */
export interface StageHalf extends Partial<Pieces> {
  /** How many pieces to make room for. Keep it constant during a round, so nothing changes its size. */
  count: number;
  /** The pieces, or a function when they need to know their size. */
  children: ReactNode | ((grid: Grid) => ReactNode);
}

export interface StageLayoutProps {
  env: Pick<StageEnv, 'scale' | 'speed'>;
  /** What it is about: baskets, a picture with gaps, shadows. */
  question: StageHalf;
  /** What there is to choose from. It lies on a shelf. */
  tray: StageHalf;
  /** Side by side or one above the other. The better one is found when this is left out. */
  direction?: 'row' | 'column';
  className?: string;
}

/** Without a wish a piece is this wide at most on a tablet. A bigger one would not be easier to play with. */
const USUAL_MAX = 220;

const roomFor = ({ width, height }: Size): StageRoom => {
  const gap = Math.round(Math.min(28, Math.max(10, Math.min(width, height) * 0.028)));
  return { width, height, gap, padding: gap };
};

/** The usual stage: a question and a tray. Everything is as big as possible and nothing scrolls, on every screen. */
export function StageLayout({ env, question, tray, direction, className }: StageLayoutProps) {
  const ref = useRef<HTMLDivElement>(null);
  const size = useStageSize(ref);
  const wish = ({ count, aspect, cols, max = USUAL_MAX }: StageHalf): Pieces => ({ count, aspect, cols, max: max * env.scale });
  // The edge keeps rings and signs of the outer pieces inside.
  const plan = size.width > 0 && planStage(roomFor({ width: size.width - 24, height: size.height - 24 }), wish(question), wish(tray), direction);
  return (
    <div ref={ref} onKeyDown={walkWithArrows} className={cx('z1-stage', className)} data-direction={plan ? plan.direction : undefined} style={{ '--z1-speed': env.speed } as CSSProperties}>
      {plan && (
        <>
          <Half half={question} grid={plan.question} />
          <div className="z1-stage-tray" style={{ padding: plan.tray.gap }}>
            <Half half={tray} grid={plan.tray} />
          </div>
        </>
      )}
    </div>
  );
}

const Half = ({ half: { children }, grid }: { half: StageHalf; grid: Grid }) => (
  <PieceGrid grid={grid}>{typeof children === 'function' ? children(grid) : children}</PieceGrid>
);
