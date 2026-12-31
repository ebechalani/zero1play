import type { StageProps } from '@zero1/engine-sdk';
import './compare.css';
import './even.css';
import { Even } from './Even.tsx';
import type { CompareConfig, CompareRound } from './logic.ts';
import { More } from './More.tsx';
import { Sign } from './Sign.tsx';

export function Stage({ round, ...rest }: StageProps<CompareConfig, CompareRound>) {
  if (round.mode === 'more') return <More round={round} {...rest} />;
  if (round.mode === 'sign') return <Sign round={round} {...rest} />;
  return <Even round={round} {...rest} />;
}
