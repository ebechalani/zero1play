import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useStageSize, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { S } from './strings.ts';

const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export interface PuzzleProps {
  env: StageEnv;
  /** Width of the board divided by its height. */
  aspect: number;
  /** What there is to do, beside or above the board. */
  plate: ReactNode;
  children(width: number): ReactNode;
}

/** A board for one, as big as possible, with a plate beside it or above it. */
export function Puzzle({ env, aspect, plate, children }: PuzzleProps) {
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const gap = between(Math.min(width, height) * 0.03, 8, 28);
  const [column, row] = [between(width * 0.17, 104, 210), between(height * 0.13, 52, 104)];
  const beside = Math.min(width - column - gap, height * aspect);
  const below = Math.min(width, (height - row - gap) * aspect);
  const mode = beside >= below ? 'sides' : 'stacked';
  return (
    <div ref={stage} className="ch-puzzle" data-mode={mode} style={{ '--z1-speed': env.speed, '--p': `${mode === 'sides' ? column : row}px`, '--gap': `${gap}px` } as CSSProperties}>
      {width > 0 && (
        <>
          <div className="ch-plate">{plate}</div>
          <div dir="ltr">{children(Math.max(beside, below))}</div>
        </>
      )}
    </div>
  );
}

/** Beyond this many extra moves nobody counts. */
const MORE = 6;

/** One ring for every move that is enough. Whoever needs more sees small dots after them. */
export function Pips({ used, best }: { used: number; best: number }) {
  const { t, n } = useLocale();
  return (
    <span className="ch-pips" role="img" aria-label={t(S.movesLeft, { used: n(used), best: n(best) })} data-few={best <= 2 || undefined}>
      {Array.from({ length: best }, (_, i) => (
        <i key={i} data-used={i < used || undefined} />
      ))}
      {Array.from({ length: Math.min(MORE, Math.max(0, used - best)) }, (_, i) => (
        <i key={`more ${i}`} data-more="" />
      ))}
    </span>
  );
}
