import type { StageProps } from '@zero1/engine-sdk';
import type { ChessConfig, ChessRound } from './logic.ts';
import { MateStage } from './MateStage.tsx';
import { MatchStage } from './MatchStage.tsx';
import { MeetStage } from './MeetStage.tsx';

/** Three games on the same board: collecting stars, puzzles, and matches for two. */
export function Stage({ round, ...rest }: StageProps<ChessConfig, ChessRound>) {
  switch (round.mode) {
    case 'meet': return <MeetStage {...rest} round={round} />;
    case 'mate': return <MateStage {...rest} round={round} />;
    default: return <MatchStage {...rest} round={round} />;
  }
}
