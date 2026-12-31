import type { StageProps } from '@zero1/engine-sdk';
import { Hat } from './Hat.tsx';
import type { SumsConfig, SumsRound } from './logic.ts';
import { Rocket } from './Rocket.tsx';
import { TenFriends } from './TenFriends.tsx';
import { TenPairs } from './TenPairs.tsx';
import { TenSplit } from './TenSplit.tsx';

export function Stage({ round, ...rest }: StageProps<SumsConfig, SumsRound>) {
  if (round.mode === 'rocket') return <Rocket round={round} {...rest} />;
  if (round.mode === 'hat') return <Hat round={round} {...rest} />;
  if (round.way === 'friends') return <TenFriends round={round} {...rest} />;
  if (round.way === 'pairs') return <TenPairs round={round} {...rest} />;
  return <TenSplit round={round} {...rest} />;
}
