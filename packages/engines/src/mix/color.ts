// What eyes make of colours: how far two of them are apart, and how a screen shows them.

/** Red, green and blue light, each from 0 to 1. Twice the number is twice the light. */
export type Rgb = readonly [number, number, number];

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const toScreen = (light: number) => (light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055);

/** The three numbers of a pixel, 0 to 255. */
export const toPixel = (color: Rgb) => color.map((light) => Math.round(toScreen(clamp(light)) * 255)) as [number, number, number];
export const toCss = (color: Rgb) => `rgb(${toPixel(color).join(' ')})`;

/** Lightness, then two directions of colour (OKLab), times 100. */
export function toLab([r, g, b]: Rgb): [number, number, number] {
  const long = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const middle = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const short = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    100 * (0.2104542553 * long + 0.793617785 * middle - 0.0040720468 * short),
    100 * (1.9779984951 * long - 2.428592205 * middle + 0.4505937099 * short),
    100 * (0.0259040371 * long + 0.7827717662 * middle - 0.808675766 * short),
  ];
}

/** How different two colours look: 0 is the same, 100 is black beside white. */
export function distance(one: Rgb, other: Rgb): number {
  const [a, b] = [toLab(one), toLab(other)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
