import type { StageApi, StageEnv } from '@zero1/engine-sdk';

/** The bells of the clock ring, and the whole clock shakes a little. */
export const useBell = ({ paused, reducedMotion, speed }: StageEnv, api: StageApi) => (clock: HTMLElement) => {
  if (paused) return;
  for (const pitch of [84, 88]) api.note(pitch, { instrument: 'glock', seconds: 0.4, volume: 0.5 });
  if (reducedMotion) return;
  clock.querySelector('.ck-bells')?.animate([0, -4, 4, -4, 4, -2, 0].map((turn) => ({ transform: `rotate(${turn}deg)` })), { duration: 520 / speed });
  clock.animate([0, -2, 2, -1, 0].map((turn) => ({ transform: `rotate(${turn}deg)` })), { duration: 520 / speed });
};
