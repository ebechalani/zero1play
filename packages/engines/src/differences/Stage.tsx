import type { StageProps } from '@zero1/engine-sdk';
import { Compare } from './Compare.tsx';
import { Detail } from './Detail.tsx';
import './differences.css';
import type { DifferencesConfig, DifferencesRound } from './logic.ts';

export function Stage({ round, ...props }: StageProps<DifferencesConfig, DifferencesRound>) {
  return round.mode === 'two' ? <Compare round={round} {...props} /> : <Detail round={round} {...props} />;
}
