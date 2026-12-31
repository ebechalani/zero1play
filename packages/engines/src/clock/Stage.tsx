import type { StageProps } from '@zero1/engine-sdk';
import './clock.css';
import { Later } from './Later.tsx';
import type { ClockConfig } from './logic.ts';
import { Read } from './Read.tsx';
import type { ClockRound } from './rounds.ts';
import { Turning } from './Turning.tsx';

export function Stage({ round, ...rest }: StageProps<ClockConfig, ClockRound>) {
  if (round.mode === 'read') return <Read round={round} {...rest} />;
  if (round.mode === 'set') return <Turning round={round} {...rest} />;
  return <Later round={round} {...rest} />;
}
