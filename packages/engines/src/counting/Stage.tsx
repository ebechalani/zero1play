import type { StageProps } from '@zero1/engine-sdk';
import { Choosing } from './Choosing.tsx';
import { Collecting } from './Collecting.tsx';
import type { CountingConfig, CountingRound } from './logic.ts';

export function Stage({ round, env, api }: StageProps<CountingConfig, CountingRound>) {
  const Game = round.mode === 'collect' ? Collecting : Choosing;
  return <Game round={round} env={env} api={api} />;
}
