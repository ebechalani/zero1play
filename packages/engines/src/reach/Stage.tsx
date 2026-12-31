import type { StageProps } from '@zero1/engine-sdk';
import type { ReachConfig, ReachRound } from './logic.ts';
import { Stones } from './Stones.tsx';
import { Target } from './Target.tsx';

export function Stage({ round, ...rest }: StageProps<ReachConfig, ReachRound>) {
  return round.mode === 'target' ? <Target round={round} {...rest} /> : <Stones round={round} {...rest} />;
}
