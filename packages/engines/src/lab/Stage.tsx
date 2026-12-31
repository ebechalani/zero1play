import type { StageProps } from '@zero1/engine-sdk';
import type { LabConfig, LabRound } from './logic.ts';
import { EnergyScene } from './EnergyScene.tsx';
import { LockScene } from './LockScene.tsx';
import { WaterScene } from './WaterScene.tsx';

export function Stage({ round, ...rest }: StageProps<LabConfig, LabRound>) {
  if (round.scene === 'water') return <WaterScene round={round} {...rest} />;
  if (round.scene === 'lock') return <LockScene round={round} {...rest} />;
  return <EnergyScene round={round} {...rest} />;
}
