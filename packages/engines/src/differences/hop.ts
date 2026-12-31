import type { StageEnv } from '@zero1/engine-sdk';

/** Whatever is touched hops, wherever it can be seen. */
export function hop(stage: HTMLElement | null, at: number, { speed, reducedMotion }: Pick<StageEnv, 'speed' | 'reducedMotion'>, delay = 0): void {
  if (reducedMotion || !stage) return;
  for (const one of stage.querySelectorAll(`.df-thing[data-at="${at}"] > .df-body > *`)) {
    one.animate(
      [{ transform: 'none' }, { transform: 'scale(1.06, 0.93)' }, { transform: 'translateY(-13%) scale(0.97, 1.05)' }, { transform: 'scale(1.04, 0.96)' }, { transform: 'none' }],
      { duration: 520 / speed, delay: delay / speed, easing: 'ease-out' },
    );
  }
}

/** Everything is found: a wave runs through the picture, from the left to the right. */
export function hopAll(stage: HTMLElement | null, things: readonly { x: number }[], env: Pick<StageEnv, 'speed' | 'reducedMotion'>): void {
  things.forEach(({ x }, at) => hop(stage, at, env, 420 + x * 480));
}
