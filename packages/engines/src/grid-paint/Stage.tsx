import type { StageProps } from '@zero1/engine-sdk';
import { Free } from './Free.tsx';
import './grid-paint.css';
import type { GridPaintConfig, GridPaintRound } from './logic.ts';
import { Rebuild } from './Rebuild.tsx';

export function Stage(props: StageProps<GridPaintConfig, GridPaintRound>) {
  return props.round.mode === 'free' ? <Free {...props} /> : <Rebuild {...props} />;
}
