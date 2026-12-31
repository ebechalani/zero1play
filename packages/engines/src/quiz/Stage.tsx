import { Icon } from '@zero1/art';
import type { StageProps } from '@zero1/engine-sdk';
import { ToyButton } from '@zero1/ui';
import type { QuizConfig, QuizRound } from './logic.ts';

export function Stage({ round, env, api }: StageProps<QuizConfig, QuizRound>) {
  const finish = () => {
    if (env.paused) return;
    api.attempt({ question: `${round.number}`, correct: true });
    api.complete();
  };
  return (
    <ToyButton size="lg" color="leaf" onClick={finish}>
      <Icon name="check" />
    </ToyButton>
  );
}
