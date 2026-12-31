import type { StageProps } from '@zero1/engine-sdk';
import type { SumsConfig, SumsRound } from './logic.ts';
import { Rocket } from './Rocket.tsx';

export function Stage({ round, ...rest }: StageProps<SumsConfig, SumsRound>) {
  if (round.mode === 'rocket') return <Rocket round={round} {...rest} />;
  return null;
}
