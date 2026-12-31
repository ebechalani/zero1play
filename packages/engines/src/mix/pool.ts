// Draws thick paint: drops that melt into each other, and marble while somebody stirs. Every pixel asks which
// drop is nearest. Where two of them meet, the new colour is born first.
import type { Rgb } from './color.ts';

/** A drop in a round well. The well reaches from -1 to 1 in both directions, however it is shown. */
export interface Blob {
  x: number;
  y: number;
  size: number;
  color: Rgb;
}

export interface Pool {
  blobs: readonly Blob[];
  /** What everything together becomes. */
  mixed: Rgb;
  /** 0: just dropped. 1: well stirred. */
  stirred: number;
  /** How far the spoon has gone around, in radians. */
  turned: number;
}

const SCREEN = Uint8ClampedArray.from({ length: 1025 }, (_, i) => {
  const light = i / 1024;
  return 255 * (light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055);
});
const onScreen = (light: number) => SCREEN[light <= 0 ? 0 : light >= 1 ? 1024 : Math.round(light * 1024)];
const smooth = (from: number, to: number, value: number) => {
  const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return share * share * (3 - 2 * share);
};

/** The sun stands in the upper left. */
const SUN = [-0.46, -0.6, 0.65];

export function drawPool(image: ImageData, { blobs, mixed, stirred, turned }: Pool): void {
  const { width, height, data } = image;
  data.fill(0);
  if (blobs.length === 0) return;
  const heights = new Float32Array(width * height);
  const edges = new Float32Array(width * height);
  const unit = Math.min(width, height) / 2;
  const together = smooth(0, 1, stirred);

  for (let row = 0, at = 0; row < height; row++) {
    const v = ((row + 0.5) / height) * 2 - 1;
    for (let column = 0; column < width; column++, at++) {
      const u = ((column + 0.5) / width) * 2 - 1;
      const far = Math.hypot(u, v);
      // The middle turns faster than the edge: that is what makes the marble.
      const turn = turned * (1.25 - Math.min(1, far)) + (turned > 0 ? 0.35 * Math.sin(far * 9 - turned) * (1 - stirred) : 0);
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      const x = u * cos + v * sin;
      const y = v * cos - u * sin;

      let field = 0;
      let first = 0;
      let nearest = blobs[0];
      let sum = 0;
      for (const blob of blobs) {
        const dx = x - blob.x * (1 - together);
        const dy = y - blob.y * (1 - together);
        const share = (blob.size * blob.size) / (dx * dx + dy * dy + 1e-5);
        field += share;
        const strong = share * share;
        sum += strong;
        if (strong > first) [first, nearest] = [strong, blob];
      }
      const edge = Math.min(1, Math.max(0, (Math.sqrt(field) - 1) * unit * 0.42 + 0.5));
      edges[at] = edge;
      if (edge === 0) continue;
      const flat = 1 / field;
      heights[at] = Math.sqrt(Math.max(0, 1 - flat * flat));
      const pure = smooth(0.55, 0.9, first / sum) * (1 - together);
      const pixel = at * 4;
      for (let channel = 0; channel < 3; channel++) data[pixel + channel] = onScreen(mixed[channel] + (nearest.color[channel] - mixed[channel]) * pure);
      // A thin furrow follows the spoon between two paints.
      heights[at] -= (1 - pure) * (1 - together) * 0.05;
    }
  }

  // Light and shade from the slope of the surface, and a soft shadow to the lower right.
  const [aside, below] = [Math.round(unit * 0.035), Math.round(unit * 0.07)];
  for (let row = 0, at = 0; row < height; row++) {
    for (let column = 0; column < width; column++, at++) {
      const pixel = at * 4;
      const edge = edges[at];
      if (edge < 1) {
        const caster = row >= below && column >= aside ? edges[at - below * width - aside] : 0;
        const shadow = caster * 0.3 * (1 - edge);
        const alpha = edge + shadow;
        if (edge === 0) [data[pixel], data[pixel + 1], data[pixel + 2]] = [40, 44, 104];
        data[pixel + 3] = alpha * 255;
        if (edge === 0) continue;
      } else data[pixel + 3] = 255;
      const left = column > 0 ? heights[at - 1] : 0;
      const right = column < width - 1 ? heights[at + 1] : 0;
      const up = row > 0 ? heights[at - width] : 0;
      const down = row < height - 1 ? heights[at + width] : 0;
      const [nx, ny] = [(left - right) * unit * 0.13, (up - down) * unit * 0.13];
      const length = Math.hypot(nx, ny, 1);
      const light = (nx * SUN[0] + ny * SUN[1] + SUN[2]) / length;
      const shade = Math.min(0, light - SUN[2]);
      const gleam = smooth(0.955, 0.995, (nx * SUN[0] * 0.62 + ny * SUN[1] * 0.62 + 0.9) / (length * Math.hypot(SUN[0] * 0.62, SUN[1] * 0.62, 0.9))) * smooth(0.12, 0.5, Math.hypot(nx, ny));
      for (let channel = 0; channel < 3; channel++) {
        const base = data[pixel + channel];
        // Shade falls towards violet, never towards grey.
        const dark = base + (([44, 26, 96][channel] * base) / 255 - base) * -shade * 0.75;
        data[pixel + channel] = dark + (255 - dark) * gleam * 0.75;
      }
    }
  }
}
