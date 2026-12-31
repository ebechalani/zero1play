import type { StageEnv } from '@zero1/engine-sdk';

/** A square that was touched answers, also when nothing changes. */
export function hop(element: Element | null | undefined, { reducedMotion, speed }: Pick<StageEnv, 'reducedMotion' | 'speed'>) {
  if (reducedMotion) return;
  element?.animate([{ transform: 'none' }, { transform: 'scale(0.86)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 260 / speed, easing: 'ease-out' });
}
