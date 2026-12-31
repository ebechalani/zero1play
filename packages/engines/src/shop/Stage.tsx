import type { StageProps } from '@zero1/engine-sdk';
import { Choice } from './Choice.tsx';
import { Counter } from './Counter.tsx';
import type { LayRound, PickRound, ShopConfig, ShopRound } from './logic.ts';

export function Stage({ round, ...rest }: StageProps<ShopConfig, ShopRound>) {
  if (round.task === 'one' || round.task === 'total') return <Choice round={round as PickRound} {...rest} />;
  return <Counter round={round as LayRound} {...rest} />;
}
