// The colours of Zero1, and whether words can be read on them.
import { INK, RAMPS, type Ramp } from '@zero1/art';
import { SWATCHES, type Swatch } from '@zero1/ui';

/** Each family of colours in the order of SWATCHES. `metal` is what the slate of the interface is called in drawings. */
const RAMP_NAMES = ['blue', 'turquoise', 'leaf', 'yellow', 'orange', 'coral', 'pink', 'purple', 'wood', 'metal'] as const;

export interface Family extends Swatch {
  /** From light to dark. The colour itself is one of them. */
  tones: readonly string[];
}
export const FAMILIES: readonly Family[] = SWATCHES.map((swatch, i) => {
  const { light, base, deep, shade }: Ramp = RAMPS[RAMP_NAMES[i]];
  return { ...swatch, tones: [light, base, deep, shade] };
});

export const sameColor = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const linear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const rgb = (color: string) => [1, 3, 5].map((at) => linear(Number.parseInt(color.slice(at, at + 2), 16) / 255));

/** From 1 for equal colours to 21 for black on white. Small text needs 4.5. */
export function contrast(a: string, b: string): number {
  const [light, dark] = [a, b].map((color) => rgb(color).reduce((sum, part, i) => sum + part * [0.2126, 0.7152, 0.0722][i], 0)).sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

interface Reading {
  /** What can be read better on it. */
  text: 'ink' | 'white';
  isEasy: boolean;
}
export function readingOn(color: string): Reading {
  const [dark, light] = [contrast(INK, color), contrast('#FFFFFF', color)];
  return { text: dark >= light ? 'ink' : 'white', isEasy: Math.max(dark, light) >= 4.5 };
}

/** Lightness and two directions of colour, in which distances are as large as they look. */
function lab(color: string): number[] {
  const [r, g, b] = rgb(color);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const distance = (a: string, b: string) => {
  const [from, to] = [lab(a), lab(b)];
  return Math.hypot(...from.map((part, i) => part - to[i]));
};
/** Two colours that children could mix up. */
export const looksLike = (a: string, b: string) => distance(a, b) < 0.075;

const closest = (color: string, offers: readonly string[]) => [...offers].sort((a, b) => distance(color, a) - distance(color, b))[0];

/** The family that a colour is a tone of, or the one that it resembles most. */
export function familyOf(color: string): Family {
  const nearest = closestTone(color);
  return FAMILIES.find(({ tones }) => tones.includes(nearest))!;
}

/** The colour of Zero1 that looks most like this one. */
export const closestTone = (color: string): string => closest(color, FAMILIES.flatMap(({ tones }) => tones));
export const isTone = (color: string) => FAMILIES.some(({ tones }) => tones.some((tone) => sameColor(tone, color)));

/** The closest tone of the same family on which words can be read. */
export const easierTone = (color: string): string => closest(color, familyOf(color).tones.filter((tone) => readingOn(tone).isEasy));
