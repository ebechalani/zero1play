import type { StageProps } from '@zero1/engine-sdk';
import { DiveGame } from './DiveGame.tsx';
import { LandGame } from './LandGame.tsx';
import type { PilotConfig, PilotRound } from './logic.ts';
import { PlanetsGame } from './PlanetsGame.tsx';

export function Stage({ round, ...props }: StageProps<PilotConfig, PilotRound>) {
  if (round.mode === 'land') return <LandGame round={round} {...props} />;
  if (round.mode === 'planets') return <PlanetsGame round={round} {...props} />;
  return <DiveGame round={round} {...props} />;
}
