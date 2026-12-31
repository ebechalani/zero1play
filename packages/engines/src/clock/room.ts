// Where the clock and the things beside it find room, on every screen.
import type { Size } from '@zero1/engine-sdk';

/** Width of the clock with its bells and feet, divided by its height. */
export const CLOCK_SHAPE = 0.95;
const GAP = 12;
/** On a usual tablet things are this much bigger than drawn. On a whiteboard they grow with it. */
const IDEAL = 1.6;
const USUAL_STAGE = 640;
/** Pixels that small fingers hit with ease. */
const COMFORTABLE = 62;

/** The desk is what stands beside the clock or below it, with its size as it is drawn. */
export interface Desk<Name extends string> {
  name: Name;
  direction: 'row' | 'column';
  width: number;
  height: number;
  /** The short side of its smallest button. */
  button: number;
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
export function planRoom<Name extends string>({ width, height }: Size, desks: readonly Desk<Name>[], scale: number, shape = CLOCK_SHAPE): Room<Name> {
  const most = IDEAL * scale * Math.max(1, Math.min(width, height) / USUAL_STAGE);
  let best: Room<Name> = { desk: desks[0], unit: 1, clock: 1 };
  let bestScore = -Infinity;
  for (const desk of desks) {
    for (let unit = 0.5; unit <= most + 0.001; unit += 0.02) {
      if (desk.width * unit > width || desk.height * unit > height) break;
      const side = desk.aside ? desk.aside * unit + GAP : 0;
      const room = desk.direction === 'row' ? { width: width - desk.width * unit - GAP, height } : { width: width - side, height: height - desk.height * unit - GAP };
      const clock = Math.floor(Math.min(room.height, room.width / shape));
      if (clock < 60) break;
      const ease = (unit * desk.button) / COMFORTABLE;
      const score = 1.3 * Math.log(clock) + Math.log(ease) * (ease < 1 ? 2.4 : 0.8);
      if (score > bestScore) [best, bestScore] = [{ desk, unit, clock }, score];
    }
  }
  return best;
}
