import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useStageSize, type StageProps } from '@zero1/engine-sdk';
import { Game, hasEraser, hasNotes } from './Game.tsx';
import type { SudokuConfig, SudokuRound } from './logic.ts';
import { planRoom, SMALLEST } from './room.ts';
import { SignPaints } from './Sign.tsx';
import './sudoku.css';
import type { Puzzle } from './think.ts';

/** Milliseconds without a new size, before the board that fits is chosen. */
const SETTLE = 80;

/** Finds out how much room there is, and which board fits into it. */
export function Stage(props: StageProps<SudokuConfig, SudokuRound>) {
  const { round, env } = props;
  const root = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(root);
  /** Follows the size until somebody touches something: nobody gets another puzzle in the middle because a window has changed. */
  const [puzzle, setPuzzle] = useState<Puzzle | null>(round.smaller ? null : round.puzzle);
  const roomFor = (one: Puzzle) => {
    const { size, cages } = one;
    return planRoom({ width, height, size, hasBlocks: cages.length === 0, buttons: size + Number(hasNotes(one)) + Number(hasEraser(one, round.wish)), scale: env.scale, isRtl: env.dir === 'rtl' });
  };
  const [isTouched, setTouched] = useState(!round.smaller);
  useEffect(() => {
    const touch = () => setTouched(true);
    addEventListener('pointerdown', touch, true);
    addEventListener('keydown', touch, true);
    return () => {
      removeEventListener('pointerdown', touch, true);
      removeEventListener('keydown', touch, true);
    };
  }, []);
  const isTight = width > 0 && roomFor(round.puzzle).cell < SMALLEST;
  useEffect(() => {
    if (width === 0 || (puzzle && isTouched)) return;
    // The first size is not the last one: the words of the helper are still finding their place.
    const timer = setTimeout(() => setPuzzle(isTight ? round.smaller : round.puzzle), SETTLE);
    return () => clearTimeout(timer);
  }, [puzzle, isTouched, width, height, isTight, round]);
  return (
    <div ref={root} className="sd-stage" style={{ '--z1-speed': env.speed } as CSSProperties} data-calm={env.reducedMotion || undefined}>
      <SignPaints />
      {puzzle && width > 0 && <Game {...props} key={puzzle.size} puzzle={puzzle} room={roomFor(puzzle)} />}
    </div>
  );
}
