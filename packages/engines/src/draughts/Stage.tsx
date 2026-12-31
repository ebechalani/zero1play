import type { StageProps } from '@zero1/engine-sdk';
import { GameStage } from './GameStage.tsx';
import type { DraughtsConfig, DraughtsRound } from './logic.ts';
import { PuzzleStage } from './PuzzleStage.tsx';

/** Matches for two, and puzzles on the same board. */
export const Stage = ({ round, ...rest }: StageProps<DraughtsConfig, DraughtsRound>) =>
  round.mode === 'game' ? <GameStage {...rest} round={round} /> : <PuzzleStage {...rest} round={round} />;
