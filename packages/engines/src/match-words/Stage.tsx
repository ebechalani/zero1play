import type { StageProps } from '@zero1/engine-sdk';
import { Choosing } from './Choosing.tsx';
import { Connecting } from './Connecting.tsx';
import type { WordsConfig, WordsRound } from './logic.ts';
import './match-words.css';

/** `env.showWords` is left alone: a name below a picture would be the answer. */
export function Stage({ round, env, api }: StageProps<WordsConfig, WordsRound>) {
  return round.mode === 'connect' ? <Connecting round={round} env={env} api={api} /> : <Choosing round={round} env={env} api={api} />;
}
