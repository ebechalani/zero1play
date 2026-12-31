import type { StageProps } from '@zero1/engine-sdk';
import { Guess } from './Guess.tsx';
import { Lock } from './Lock.tsx';
import type { SecretCodeConfig, SecretCodeRound } from './logic.ts';

export function Stage({ round, ...rest }: StageProps<SecretCodeConfig, SecretCodeRound>) {
  return round.kind === 'lock' ? <Lock round={round} {...rest} /> : <Guess round={round} {...rest} />;
}
