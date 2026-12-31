// Light adds up: where red, green and blue meet, more light comes back than from any of them alone.
import type { Rgb } from './color.ts';

export const LAMPS = ['red', 'green', 'blue'] as const;
export type Lamp = (typeof LAMPS)[number];
/** The brightness of every lamp in steps, in the order of `LAMPS`. 0 is off. */
export type Lights = readonly number[];

/** The bit of light that is always there in a theatre, so that nobody disappears in the dark. */
const DARK: Rgb = [0.014, 0.017, 0.036];
/** Every step of a lamp looks like about the same step to our eyes: the light grows faster and faster. The first of five can still be seen on a dark tablet. */
const brightness = (step: number, steps: number) => (step / steps) ** 1.8;
/** What each lamp really sends out: strong toy colours, and together exactly white. */
const COLORS: readonly Rgb[] = [
  [0.94, 0.035, 0.03],
  [0.045, 0.93, 0.05],
  [0.015, 0.035, 0.92],
];

/** What a white wall looks like with these lamps. */
export function addLights(lights: Lights, steps: number): Rgb {
  return DARK.map((dark, channel) => Math.min(1, lights.reduce((sum, step, lamp) => sum + brightness(step, steps) * COLORS[lamp][channel], dark))) as unknown as Rgb;
}

export function lightsOf(steps: number): Lights[] {
  const values = Array.from({ length: steps + 1 }, (_, step) => step);
  return values.flatMap((red) => values.flatMap((green) => values.map((blue) => [red, green, blue])));
}
