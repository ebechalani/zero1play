import type { StageProps } from '@zero1/engine-sdk';
import { Ask } from './Ask.tsx';
import './discover.css';
import type { DiscoverConfig, DiscoverRound } from './logic.ts';
import { Look } from './Look.tsx';
import { Order } from './Order.tsx';

/** First a visit, then the questions about it. */
export function Stage({ round, ...rest }: StageProps<DiscoverConfig, DiscoverRound>) {
  if (round.kind === 'look') return <Look round={round} {...rest} />;
  if (round.kind === 'order') return <Order round={round} {...rest} />;
  return <Ask round={round} {...rest} />;
}
