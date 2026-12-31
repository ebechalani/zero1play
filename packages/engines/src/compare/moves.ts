import type { StageEnv } from '@zero1/engine-sdk';

type Calm = Pick<StageEnv, 'reducedMotion' | 'speed'>;

const move = (element: Element | null | undefined, frames: Keyframe[], ms: number, { reducedMotion, speed }: Calm) => {
  if (!reducedMotion) element?.animate(frames, { duration: ms / speed, easing: 'ease-out' });
};

/** Not this one. */
export const shake = (element: Element | null | undefined, env: Calm) =>
  move(element, [0, -2.4, 2.2, -1.6, 1, 0].map((x) => ({ transform: `translateX(${x}%)` })), 440, env);

export const hop = (element: Element | null | undefined, env: Calm) =>
  move(element, [{ transform: 'none' }, { transform: 'scale(1.05, .93)', offset: 0.25 }, { transform: 'translateY(-6%) scale(.97, 1.04)', offset: 0.55 }, { transform: 'none' }], 400, env);

/** A door swallows something. */
export const gulp = (element: Element | null | undefined, env: Calm) =>
  move(element, [{ transform: 'none' }, { transform: 'scale(1.07, .95)', offset: 0.3 }, { transform: 'scale(.97, 1.04)', offset: 0.6 }, { transform: 'none' }], 380, env);
