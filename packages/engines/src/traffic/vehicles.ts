// The vehicles of the car park as pictures, each made once.
import { draw, type Ramp } from '@zero1/art';
import { beetle, cabrio, iceCream, pickup, smallCar, taxi, van } from './cars.ts';
import { Chassis, MARGIN, PLACE, type Heading } from './chassis.ts';
import { ballLorry, bus, fireEngine, milkLorry, timberLorry } from './lorries.ts';

const ramp = (light: string, base: string, deep: string, shade: string): Ramp => ({ light, base, deep, shade });
export const PAINTS = {
  red: ramp('#FF9C8F', '#F0403F', '#C6223F', '#8E1840'),
  fire: ramp('#FFB08A', '#F2542D', '#CB3318', '#8F2420'),
  blue: ramp('#93B8FF', '#3474F5', '#1B46B8', '#1E2F86'),
  turquoise: ramp('#8FF0E2', '#1CC4B1', '#0E8F86', '#0B6470'),
  leaf: ramp('#C6EF8C', '#63CB58', '#2E9E5B', '#1B7256'),
  purple: ramp('#D6C4FF', '#9468FA', '#6938D9', '#47249E'),
  pink: ramp('#FFDCEB', '#FF9DC5', '#E45C99', '#A93A7C'),
  yellow: ramp('#FFECA8', '#FFC933', '#F08C1A', '#C9620F'),
  sky: ramp('#E3F6FF', '#86CDFB', '#4BA3EA', '#2F7DCB'),
} satisfies Record<string, Ramp>;
export type PaintName = keyof typeof PAINTS;

const CARS = { taxi, smallCar, beetle, cabrio, pickup, van, iceCream };
const LORRIES = { bus, fireEngine, ballLorry, timberLorry, milkLorry };
export const MODELS = { ...CARS, ...LORRIES };
export type Model = keyof typeof MODELS;
export const isLong = (model: Model) => model in LORRIES;

const drawn = new Map<string, string>();
export function vehiclePicture(model: Model, paint: PaintName, heading: Heading): string {
  const name = `traffic-${model}-${paint}-${heading}`;
  let svg = drawn.get(name);
  if (!svg) {
    const [length, width] = [(isLong(model) ? 3 : 2) * PLACE, PLACE].map((size) => size + 2 * PLACE * MARGIN);
    const isLying = heading === 'left' || heading === 'right';
    svg = draw(name, (art) => MODELS[model](new Chassis(art, heading, length - 2 * PLACE * MARGIN), PAINTS[paint]), isLying ? length : width, isLying ? width : length);
    drawn.set(name, svg);
  }
  return svg;
}
