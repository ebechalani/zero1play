import type { StageProps } from '@zero1/engine-sdk';
import { Coloring } from './Coloring.tsx';
import type { PaintConfig, PaintRound } from './logic.ts';
import { Painting } from './Painting.tsx';
import { Wheels } from './Wheels.tsx';

export function Stage({ round, ...rest }: StageProps<PaintConfig, PaintRound>) {
  if (round.mode === 'color-in') return <Coloring round={round} {...rest} />;
  if (round.mode === 'wheels') return <Wheels round={round} {...rest} />;
  return <Painting round={round} {...rest} />;
}
