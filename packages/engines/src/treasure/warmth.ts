import { mix } from '@zero1/art';

/** From next to the treasure to far away. */
const COLOURS = ['#EE3B4A', '#FF7D33', '#FFC02B', '#8FD46A', '#2CC4C0', '#3B82F6', '#1F3AA6'];

export function colourOf(steps: number, coldest: number): string {
  const at = (Math.min(1, Math.max(0, (steps - 1) / (coldest - 1))) * (COLOURS.length - 1));
  const below = Math.min(COLOURS.length - 2, Math.floor(at));
  return mix(COLOURS[below], COLOURS[below + 1], at - below);
}

/** Warmer sounds higher: a scale of five notes, so that all of them fit together. */
const SCALE = [0, 2, 4, 7, 9];
export function pitchOf(steps: number, coldest: number): number {
  const height = Math.max(0, coldest - steps);
  return 55 + 12 * Math.floor(height / SCALE.length) + SCALE[height % SCALE.length];
}
