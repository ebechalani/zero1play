// Three round patches of light on a white cloth. Light adds up, so every pixel is a sum.
import { toPixel } from './color.ts';
import { addLights, LAMPS, type Lights } from './spots.ts';

export interface Patch { x: number; y: number; radius: number }

/** Where the lamps meet the cloth: red to the left, green in the middle, blue to the right. All in pixels. */
export function patchesOn(width: number, height: number): Patch[] {
  const radius = Math.min(height * 0.36, width * 0.25);
  const reach = radius * 0.62;
  const [x, y] = [width / 2, height * 0.5];
  return [
    { x: x - reach * 0.95, y: y + reach * 0.5, radius },
    { x, y: y - reach * 0.75, radius },
    { x: x + reach * 0.95, y: y + reach * 0.5, radius },
  ];
}

/** How much light of every lamp falls on each pixel, from 0 to 255. */
export function shapesOf(width: number, height: number): Uint8Array[] {
  return patchesOn(width, height).map(({ x, y, radius }) => {
    const shape = new Uint8Array(width * height);
    for (let row = 0, at = 0; row < height; row++) {
      for (let column = 0; column < width; column++, at++) {
        const inside = (radius - Math.hypot(column + 0.5 - x, row + 0.5 - y)) / (radius * 0.05);
        shape[at] = Math.min(1, Math.max(0, inside + 0.5)) * 255;
      }
    }
    return shape;
  });
}

/** Draws the light. Almost every pixel is one of eight colours, and only the soft edges are calculated. */
export function drawGlow(image: ImageData, shapes: readonly Uint8Array[], lights: Lights, steps: number): void {
  const { data } = image;
  const known = new Map<number, [number, number, number]>();
  for (let at = 0; at < shapes[0].length; at++) {
    const key = shapes[0][at] * 65536 + shapes[1][at] * 256 + shapes[2][at];
    let pixel = known.get(key);
    if (!pixel) known.set(key, (pixel = toPixel(addLights(LAMPS.map((_, lamp) => (lights[lamp] * shapes[lamp][at]) / 255), steps))));
    [data[at * 4], data[at * 4 + 1], data[at * 4 + 2], data[at * 4 + 3]] = [...pixel, 255];
  }
}
