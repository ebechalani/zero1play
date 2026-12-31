import type { StageProps } from '@zero1/engine-sdk';
import './fractions.css';
import './bars.css';
import type { FractionsConfig, FractionsRound } from './logic.ts';
import { MakeStage } from './MakeStage.tsx';
import { NameStage } from './NameStage.tsx';
import { SameStage } from './SameStage.tsx';
import { SumStage } from './SumStage.tsx';
import { TenthsStage } from './TenthsStage.tsx';

export function Stage({ round, ...props }: StageProps<FractionsConfig, FractionsRound>) {
  if (round.mode === 'make') return <MakeStage {...props} round={round} />;
  if (round.mode === 'name') return <NameStage {...props} round={round} />;
  if (round.mode === 'same') return <SameStage {...props} round={round} />;
  if (round.mode === 'tenths') return <TenthsStage {...props} round={round} />;
  return <SumStage {...props} round={round} />;
}
