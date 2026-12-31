import { Icon } from '@zero1/art';
import type { StageProps } from '@zero1/engine-sdk';
import { ToyButton } from '@zero1/ui';
import type { ColumnsConfig, ColumnsRound } from './logic.ts';

export function Stage({ round, env, api }: StageProps<ColumnsConfig, ColumnsRound>) {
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
