import { useRef, type CSSProperties, type ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import { useStageSize, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Side } from '../kit/match/rules.ts';
import { DISCS } from './drawings.ts';
import { S } from './strings.ts';

const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export interface PuzzleTableProps {
  env: StageEnv;
  /** Width of the board divided by its height. */
  aspect: number;
  /** The side that is to be taken, how many there are, and how many are taken. */
  victims: Side;
  all: number;
  taken: number;
  /** One piece of the child is given away first. Null: not in this puzzle. */
  isGiven: boolean | null;
  children(width: number): ReactNode;
}

/** A board for one, as big as possible, and a plate with a hollow for every piece that is to be taken. */
export function PuzzleTable({ env, aspect, victims, all, taken, isGiven, children }: PuzzleTableProps) {
  const { t, n } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const gap = between(Math.min(width, height) * 0.03, 8, 28);
  const [column, row] = [between(width * 0.13, 76, 150), between(height * 0.12, 50, 92)];
  const beside = Math.min(width - column - gap, height * aspect);
  const below = Math.min(width, (height - row - gap) * aspect);
  const mode = beside >= below ? 'sides' : 'stacked';
  const plate = mode === 'sides' ? column : row;
  const holes = all + (isGiven === null ? 0 : 1);
  // Room for all hollows one after the other, with an arrow after the first one if there is something to give.
  const long = mode === 'sides' ? Math.max(beside, below) : width;
  const hole = Math.min(plate * 0.72, (long * 0.94) / (holes * 1.16 + (isGiven === null ? 0.3 : 0.9)));
  return (
    <div ref={stage} className="dr-puzzle" data-mode={mode} style={{ '--z1-speed': env.speed, '--p': `${plate}px`, '--h': `${hole}px`, '--gap': `${gap}px` } as CSSProperties}>
      {width > 0 && (
        <>
          <div className="dr-plate" role="img" aria-label={t(S.toTake, { n: n(taken), all: n(all) })}>
            {isGiven !== null && (
              <>
                <span className="dr-hole" data-gives={isGiven ? 'done' : 'now'}>
                  <Drawing svg={DISCS[victims === 0 ? 1 : 0]} />
                </span>
                <svg className="dr-then" viewBox="0 0 40 40" aria-hidden="true">
                  <path d="M8 13L20 26L32 13" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </>
            )}
            {Array.from({ length: all }, (_, i) => (
              <span key={i} className="dr-hole" data-tray={i === Math.min(taken, all - 1) ? victims : undefined}>
                <Drawing svg={DISCS[victims]} data-full={i < taken || undefined} />
              </span>
            ))}
          </div>
          <div dir="ltr">{children(Math.max(beside, below))}</div>
        </>
      )}
    </div>
  );
}
