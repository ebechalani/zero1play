import type { ColorId } from './palette.ts';

/** Any of these sound well together, so every colour can have a note of its own. */
const SCALE = [60, 62, 64, 67, 69];

export function noteOf(colors: readonly ColorId[], color: ColorId): number {
  const place = colors.indexOf(color);
  return SCALE[place % SCALE.length] + 12 * Math.floor(place / SCALE.length);
}
