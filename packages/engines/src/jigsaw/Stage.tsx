import type { StageProps } from '@zero1/engine-sdk';
import type { JigsawConfig, JigsawRound } from './logic.ts';
import { Pieces } from './Pieces.tsx';
import { Slide } from './Slide.tsx';

export const Stage = ({ config, round, roundIndex, env, api }: StageProps<JigsawConfig, JigsawRound>) =>
  round.mode === 'pieces' ? <Pieces config={config} round={round} isFirst={roundIndex === 0} env={env} api={api} /> : <Slide config={config} round={round} env={env} api={api} />;
