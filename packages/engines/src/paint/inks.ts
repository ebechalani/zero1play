// How the colours of the paint box look: in light, in shade, and as wax.
import { RAMPS, type Ramp } from '@zero1/art';
import type { ColorId } from './palette.ts';

export interface Ink extends Ramp {
  /** The grains where a crayon leaves the paper lighter. */
  wax: string;
}

const ink = (ramp: Ramp, wax: string): Ink => ({ ...ramp, wax });

export const INKS: Record<ColorId, Ink> = {
  red: ink(RAMPS.red, '#FF9C8F'),
  orange: ink(RAMPS.orange, '#FFC68F'),
  yellow: ink({ ...RAMPS.yellow, light: '#FFF0B8', base: '#FFCB2E' }, '#FFE58F'),
  green: ink(RAMPS.leaf, '#A6E39B'),
  sky: ink({ ...RAMPS.sky, base: '#6FC5FF', deep: '#3E9BEA' }, '#BFE6FF'),
  blue: ink(RAMPS.blue, '#7FA8FF'),
  purple: ink(RAMPS.purple, '#C2A6FF'),
  pink: ink(RAMPS.pink, '#FFC9DF'),
  sand: ink({ ...RAMPS.skinLight, light: '#FFF0E4' }, '#FFE6D3'),
  brown: ink(RAMPS.bark, '#CF9A6D'),
  black: ink({ light: '#7D86A8', base: '#30364F', deep: '#1B2036', shade: '#101426' }, '#5F6788'),
  white: ink({ light: '#FFFFFF', base: '#FFFFFF', deep: '#D5DEF7', shade: '#A9B7E2' }, '#EEF2FF'),
};

/** From the outside to the inside. */
export const RAINBOW = [INKS.red.base, INKS.orange.base, INKS.yellow.base, INKS.green.base, INKS.sky.deep, INKS.purple.base];

/** Red, green and blue from 0 to 255. */
export const channelsOf = (color: ColorId): [number, number, number] => {
  const value = Number.parseInt(INKS[color].base.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
};
