// What a computer can tell about a picture by looking at it: does it stand out from the ground, has it a ground of its own?

export interface PictureFacts {
  /** How much of its outline stands out from a colour, 0 to 1. */
  seenOn(ground: Rgb): number;
  isEmpty: boolean;
  /** It fills its whole rectangle, like a photo. */
  isOpaque: boolean;
  /** The average colour of its upper edge. */
  sky: string;
  isDark: boolean;
}
export type Rgb = readonly [number, number, number];

const linear = (value: number) => (value <= 10.31475 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4);
const luminance = (r: number, g: number, b: number) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

/** Lightness and the two axes of colour of OKLab, where equal steps look equal. */
function oklab(r: number, g: number, b: number): Rgb {
  const [x, y, z] = [linear(r), linear(g), linear(b)];
  const l = Math.cbrt(0.4122214708 * x + 0.5363325363 * y + 0.0514459929 * z);
  const m = Math.cbrt(0.2119034982 * x + 0.6806995451 * y + 0.1073969566 * z);
  const s = Math.cbrt(0.0883024619 * x + 0.2817188376 * y + 0.6299787005 * z);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** Two colours can be told apart when one is clearly lighter, or has clearly another tint. */
const CONTRAST = 1.6;
const TINT = 0.13;
const SOLID = 128;

export function readPixels(data: Uint8ClampedArray, width: number, height: number): PictureFacts {
  const isSolid = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * 4 + 3] >= SOLID;
  const outline: { light: number; tint: Rgb }[] = [];
  let [solid, frame, solidFrame, lightness] = [0, 0, 0, 0];
  const sky = [0, 0, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isFrame = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      if (isFrame) frame++;
      if (!isSolid(x, y)) continue;
      const at = (y * width + x) * 4;
      const [r, g, b] = [data[at], data[at + 1], data[at + 2]];
      const tint = oklab(r, g, b);
      solid++;
      lightness += tint[0];
      if (isFrame) solidFrame++;
      if (y < height / 8) [r, g, b, 1].forEach((value, i) => (sky[i] += value));
      if (!isSolid(x - 1, y) || !isSolid(x + 1, y) || !isSolid(x, y - 1) || !isSolid(x, y + 1)) outline.push({ light: luminance(r, g, b), tint });
    }
  }
  return {
    seenOn(ground) {
      const light = luminance(...ground);
      const [, a, b] = oklab(...ground);
      const seen = outline.filter((edge) => (Math.max(edge.light, light) + 0.05) / (Math.min(edge.light, light) + 0.05) >= CONTRAST || Math.hypot(edge.tint[1] - a, edge.tint[2] - b) >= TINT);
      return outline.length === 0 ? 1 : seen.length / outline.length;
    },
    isEmpty: solid === 0,
    isOpaque: solidFrame > frame * 0.9,
    sky: `#${sky.slice(0, 3).map((sum) => Math.round(sum / Math.max(1, sky[3])).toString(16).padStart(2, '0')).join('')}`,
    isDark: solid > 0 && lightness / solid < 0.5,
  };
}
