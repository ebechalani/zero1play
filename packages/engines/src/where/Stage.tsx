import type { StageProps } from '@zero1/engine-sdk';
import { HandsStage } from './HandsStage.tsx';
import type { WhereConfig, WhereRound } from './logic.ts';
import { NameStage } from './NameStage.tsx';
import { PutStage } from './PutStage.tsx';
import './where.css';

export function Stage({ round, env, api }: StageProps<WhereConfig, WhereRound>) {
  if (round.mode === 'name') return <NameStage round={round} env={env} api={api} />;
  if (round.mode === 'put') return <PutStage round={round} env={env} api={api} />;
  return <HandsStage round={round} env={env} api={api} />;
}
