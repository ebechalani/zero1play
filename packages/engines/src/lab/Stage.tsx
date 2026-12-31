import type { StageProps } from '@zero1/engine-sdk';
import type { LabConfig, LabRound } from './logic.ts';
import { WaterScene } from './WaterScene.tsx';

export function Stage({ round, ...rest }: StageProps<LabConfig, LabRound>) {
  if (round.scene === 'water') return <WaterScene round={round} {...rest} />;
  return null;
}
