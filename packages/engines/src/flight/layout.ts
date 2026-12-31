// Where everything is in the sky, for every shape of the screen. Pixels, from the upper left corner.
import type { Size } from '@zero1/engine-sdk';
import type { Craft, FlightRound } from './logic.ts';

export interface Spot {
  x: number;
  y: number;
}

export interface SkyPlan extends Size {
  cloud: Size;
  /** Distance between two clouds that follow each other in the same row. */
  follow: number;
  /** The middles of the rows. */
  rows: number[];
  cols: number;
  /** How far clouds move up and down. They never touch the row next to them. */
  bob: number;
  craft: Size;
  /** The point of the plane that touches clouds, as a share of its box. */
  nose: Spot;
  /** Where it waits: on the left, between two rows, where all clouds pass by. */
  home: Spot;
  flag: Size;
  /** The upper middle of every flag, and where the rope of each line begins, sags and ends. */
  flags: Spot[];
  ropes: { from: Spot; low: Spot; to: Spot }[];
  /** The label with the step, at the beginning of the string. */
  badge: Spot & Size;
}

export const CLOUD_SHAPE = 1.5;
const CRAFTS: Record<Craft, { shape: number; height: number; nose: Spot }> = {
  plane: { shape: 1.42, height: 1.16, nose: { x: 0.93, y: 0.56 } },
  balloon: { shape: 0.72, height: 1.75, nose: { x: 0.6, y: 0.5 } },
};
const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** The string of flags sags between the upper corners. On a narrow screen it hangs there in two lines. */
function hang({ width, height }: Size, count: number, hasBadge: boolean, isRtl: boolean): Pick<SkyPlan, 'flag' | 'flags' | 'ropes' | 'badge'> & { low: number } {
  const edge = between(width * 0.03, 12, 40);
  const badgeOf = (lines: number) => (hasBadge ? between(Math.min(height * 0.15, width * (lines > 1 ? 0.17 : 0.1)), 44, 96) : 0);
  const pitchOf = (lines: number) => (width - 2 * edge - badgeOf(lines)) / Math.ceil(count / lines);
  const lines = pitchOf(1) < 46 && height > width * 0.8 ? 2 : 1;
  const badge = badgeOf(lines);
  const perLine = Math.ceil(count / lines);
  const pitch = Math.min(pitchOf(lines), height * 0.17, 112);
  const flag = { width: pitch * 0.86, height: Math.min(pitch, height * 0.15) };
  const sag = Math.min(height * 0.035, flag.height * 0.4);
  const top = Math.max(6, height * 0.014);
  const lineHeight = flag.height + sag + 5;
  const flags = Array.from({ length: count }, (_, i): Spot => {
    const line = Math.floor(i / perLine);
    // A shorter last line begins below the first flag, not in the middle.
    const x = width / 2 + (badge * (isRtl ? -1 : 1)) / 2 + ((i % perLine) - (perLine - 1) / 2) * pitch * (isRtl ? -1 : 1);
    const across = (2 * x) / width - 1;
    return { x, y: top + line * lineHeight + sag * (1 - across * across) };
  });
  const ropes = Array.from({ length: lines }, (_, line) => {
    const y = top + line * lineHeight;
    return { from: { x: 0, y }, low: { x: width / 2, y: y + 2 * sag }, to: { x: width, y } };
  });
  const begin = flags[0].x + (isRtl ? 1 : -1) * (pitch / 2 + badge / 2);
  return { flag, flags, ropes, badge: { x: begin, y: top + sag * 0.5, width: badge * 0.92, height: badge * 0.92 }, low: top + lines * lineHeight };
}

export function planSky(size: Size, round: Pick<FlightRound, 'signs' | 'rule' | 'clouds' | 'bobs' | 'craft'>, { isRtl = false, scale = 1 } = {}): SkyPlan {
  const { width, height } = size;
  const { low, ...string } = hang(size, round.signs.length, round.rule !== null, isRtl);
  const craft = CRAFTS[round.craft];
  const top = low + height * 0.02;
  const room = height * 0.965 - top;
  const share = round.bobs ? 0.7 : 0.88;
  // At least two rows, or there would be nothing to steer.
  const best = Array.from({ length: round.clouds - 1 }, (_, i) => i + 2)
    .map((rows) => {
      const cols = Math.ceil(round.clouds / rows);
      // Beside the clouds there is always room for the plane, which waits on the left.
      const byWidth = (width * (cols > 1 ? 0.61 : 0.36)) / (1 + (cols - 1) * 1.14 + (cols > 1 ? 0.25 : 0));
      return { rows, cols, cloud: Math.min(byWidth, ((room * share) / rows) * CLOUD_SHAPE, 250 * scale) };
    })
    .reduce((a, b) => (b.cloud > a.cloud + 1 ? b : a));
  const cloud = { width: best.cloud, height: best.cloud / CLOUD_SHAPE };
  const pitch = Math.min(room / best.rows, cloud.height * 1.75);
  const first = top + room / 2 - ((best.rows - 1) * pitch) / 2;
  const craftHeight = Math.min(cloud.height * craft.height, height * 0.5);
  const rows = Array.from({ length: best.rows }, (_, row) => first + row * pitch);
  const flying = { width: craftHeight * craft.shape, height: craftHeight };
  return {
    ...size,
    ...string,
    cloud,
    cols: best.cols,
    follow: cloud.width * 1.14,
    rows,
    bob: round.bobs ? Math.min(cloud.height * 0.22, (pitch - cloud.height) / 2) * 0.95 : 0,
    craft: flying,
    nose: craft.nose,
    home: { x: Math.max(width * 0.2, flying.width * craft.nose.x + 8), y: rows[Math.floor(best.rows / 2) - 1] + pitch / 2 },
  };
}
