import type { CSSProperties } from 'react';
import type { ToyColor } from '@zero1/ui';

/** A colour of the toy box, or any other one, such as the colour that the catalogue gives to a habitat. */
export type Paint = ToyColor | `#${string}`;

/** On colours that are lighter than this, ink can be read better than white. */
const LIGHT = 0.23;

/** What an element with the class `z1-paint` needs to have this colour, with its own highlight, edge and shadow. */
export function paintProps(paint: Paint): { 'data-paint'?: ToyColor; style?: CSSProperties } {
  if (!isHex(paint)) return { 'data-paint': paint };
  const rgb = channels(paint);
  const { h, s, l } = toHsl(rgb);
  // Darker along its own hue. Mixed with ink, yellow would turn into mud.
  const darker = (share: number) => `hsl(${h.toFixed()} ${(s * 100).toFixed()}% ${(l * share * 100).toFixed()}%)`;
  return {
    style: {
      '--light': `color-mix(in oklab, ${paint} 45%, white)`,
      '--base': paint,
      '--deep': darker(0.78),
      '--shade': darker(0.55),
      '--label': luminance(rgb) > LIGHT ? 'var(--color-ink)' : 'var(--color-white)',
    } as CSSProperties,
  };
}

const isHex = (paint: Paint): paint is `#${string}` => paint.startsWith('#');

/** Red, green and blue from 0 to 1. */
function channels(hex: string): number[] {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex;
  return [1, 3, 5].map((at) => parseInt(full.slice(at, at + 2), 16) / 255);
}

function luminance(rgb: number[]): number {
  const [r, g, b] = rgb.map((share) => (share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function toHsl([r, g, b]: number[]) {
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const [l, range] = [(max + min) / 2, max - min];
  if (range === 0) return { h: 0, s: 0, l };
  const sector = max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return { h: sector * 60, s: range / (1 - Math.abs(2 * l - 1)), l };
}
