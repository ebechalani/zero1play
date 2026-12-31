// Where the clock and the things beside it find room, on every screen.
import type { Size } from '@zero1/engine-sdk';

/** Width of the clock with its bells and feet, divided by its height. */
export const CLOCK_SHAPE = 0.95;
const GAP = 12;
/** On a usual tablet things are this much bigger than drawn. On a whiteboard they grow with it. */
const IDEAL = 1.35;
const USUAL_STAGE = 640;

/** The desk is what stands beside the clock or below it, with its size as it is drawn. */
export interface Desk<Name extends string> {
  name: Name;
  direction: 'row' | 'column';
  width: number;
  height: number;
  /** Room beside the clock, for something that explains it. */
  aside?: number;
}

export interface Room<Name extends string> {
  desk: Desk<Name>;
  /** Pixels for one unit of the drawing. */
  unit: number;
  /** Height of the clock. */
  clock: number;
}

/** Tries every desk and every share for the clock. Both count: a large clock, and buttons that small fingers hit. */
export function planRoom<Name extends string>({ width, height }: Size, desks: readonly Desk<Name>[], scale: number): Room<Name> {
  const most = IDEAL * scale * Math.max(1, Math.min(width, height) / USUAL_STAGE);
  let best: Room<Name> = { desk: desks[0], unit: 1, clock: 1 };
  let bestScore = -Infinity;
  for (const desk of desks) {
    for (let unit = 0.6; unit <= most + 0.001; unit += 0.02) {
      const side = (desk.aside ?? 0) * unit;
      const room = desk.direction === 'row' ? { width: width - desk.width * unit - GAP, height } : { width: side > 0 ? width - side - GAP : width, height: height - desk.height * unit - GAP };
      if (desk.width * unit > width || desk.height * unit > height) break;
      const clock = Math.floor(Math.min(room.height, room.width / CLOCK_SHAPE));
      if (clock < 60) break;
      const score = 1.3 * Math.log(clock) + Math.log(unit) * (unit < 1 ? 3 : 1);
      if (score > bestScore) [best, bestScore] = [{ desk, unit, clock }, score];
    }
  }
  return best;
}
