// Where the balloon, the line and the numbers are. Pure, so that a test can look at every screen.
import type { Size } from '@zero1/engine-sdk';
import type { Span } from './halves.ts';

export type LineKind = 'stones' | 'rope';
/** Up to here every number is a stone that can be touched. */
export const MOST_STONES = 10;
export const kindFor = (max: number, input: 'line' | 'pad'): LineKind => (input === 'line' && max <= MOST_STONES ? 'stones' : 'rope');

export interface SkyRoom {
  /** The buttons are beside the sky, not below it. */
  isLow: boolean;
  buttons: number;
  /** The place for the balloon. */
  sky: Size;
  balloon: number;
  /** The strip with the numbers. */
  strip: number;
  cols: number;
  rows: number;
  stone: number;
  /** Free at both ends of a rope. */
  edge: number;
  /** How large numbers and knobs are: 1 on a phone, more on a big screen. */
  zoom: number;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function skyRoom({ width, height }: Size, kind: LineKind, max: number, hasButtons: boolean, scale = 1): SkyRoom {
  const isLow = hasButtons && height < 330 && width > height * 1.5;
  const buttons = hasButtons ? clamp(Math.min(width, height) * 0.16, 64, 130) : 0;
  const inner: Size = { width: width - (isLow ? buttons * 1.5 : 0), height: height - (hasButtons && !isLow ? buttons * 1.35 : 0) };
  let [cols, rows, stone] = [max, 1, 0];
  if (kind === 'stones') {
    const sizeOf = (rows: number) => Math.min((inner.width - 12) / Math.ceil(max / rows) / 1.12, (inner.height * 0.46) / rows / 1.12, 150 * scale);
    rows = sizeOf(1) < 58 && sizeOf(2) > sizeOf(1) ? 2 : 1;
    cols = Math.ceil(max / rows);
    stone = sizeOf(rows);
  }
  const strip = kind === 'stones' ? stone * 1.12 * rows + 16 : clamp(inner.height * 0.2, 72, 176);
  const sky = { width: inner.width, height: inner.height - strip };
  // The balloon rises and sinks by a share of the sky, and never leaves it.
  const balloon = clamp(Math.min(sky.height * 0.62, sky.width * 0.46), 40, 480 * scale);
  const zoom = clamp(Math.min(inner.width / 620, inner.height / 420), 1, 1.75);
  return { isLow, buttons, sky, balloon, strip, cols, rows, stone, edge: clamp(width * 0.07, 34, 90), zoom };
}

/** How far the balloon rises or sinks, in pixels. */
export const liftFor = ({ sky, balloon }: SkyRoom) => Math.max(8, (sky.height - balloon * 1.22) / 2 - 4);

/** Where a number is on the line, from the left. */
export function spotOf(value: number, { low, high }: Span, { edge, sky, cols, stone, rows }: SkyRoom, kind: LineKind): number {
  if (kind === 'stones') return sky.width / 2 + (((value - 1) % cols) - (cols - 1) / 2) * stone * 1.12 * (rows > 0 ? 1 : 0);
  if (high === low) return sky.width / 2;
  return edge + ((value - low) / (high - low)) * (sky.width - edge * 2);
}
/** The number below a finger. */
export const valueAt = (x: number, { low, high }: Span, { edge, sky }: SkyRoom) =>
  clamp(Math.round(low + ((x - edge) / Math.max(1, sky.width - edge * 2)) * (high - low)), low, high);
