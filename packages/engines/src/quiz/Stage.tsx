import type { StageProps } from '@zero1/engine-sdk';
import { GrammarStage } from './Grammar.tsx';
import type { QuizConfig, QuizRound } from './logic.ts';
import { QuestionStage } from './Question.tsx';
import './quiz.css';
import { SpotStage } from './Spot.tsx';

export function Stage(props: StageProps<QuizConfig, QuizRound>) {
  const { round } = props;
  switch (round.mode) {
    case 'grammar':
      return <GrammarStage {...props} round={round} />;
    case 'spot':
      return <SpotStage {...props} round={round} />;
    default:
      return <QuestionStage {...props} round={round} />;
  }
}
