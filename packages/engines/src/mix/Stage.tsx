import type { StageProps } from '@zero1/engine-sdk';
import { Light } from './Light.tsx';
import type { LightRound, MixConfig, MixRound, PaintRound } from './logic.ts';
import './mix.css';
import { Paint } from './Paint.tsx';

/** Paint on a palette, or light in a theatre. */
export function Stage(props: StageProps<MixConfig, MixRound>) {
  return props.round.medium === 'light' ? <Light {...(props as StageProps<MixConfig, LightRound>)} /> : <Paint {...(props as StageProps<MixConfig, PaintRound>)} />;
}
