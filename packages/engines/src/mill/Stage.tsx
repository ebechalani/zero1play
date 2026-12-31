import { Icon } from '@zero1/art';
import type { StageProps } from '@zero1/engine-sdk';
import { ToyButton } from '@zero1/ui';
import type { MillConfig, MillRound } from './logic.ts';

export function Stage({ round, env, api }: StageProps<MillConfig, MillRound>) {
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
