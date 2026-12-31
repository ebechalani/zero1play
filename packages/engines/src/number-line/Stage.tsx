import type { StageProps } from '@zero1/engine-sdk';
import { Jump } from './Jump.tsx';
import type { NumberLineConfig, NumberLineRound } from './logic.ts';
import './number-line.css';
import { Place } from './Place.tsx';
import { Read } from './Read.tsx';
import { Street } from './Street.tsx';

export function Stage({ round, ...rest }: StageProps<NumberLineConfig, NumberLineRound>) {
  if (round.mode === 'neighbours') return <Street round={round} {...rest} />;
  if (round.mode === 'read') return <Read round={round} {...rest} />;
  if (round.mode === 'place') return <Place round={round} {...rest} />;
  return <Jump round={round} {...rest} />;
}
