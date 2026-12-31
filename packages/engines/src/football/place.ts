// From the units of the pitch to pixels. We look at it from above at a slight angle: what lies on the
// grass is a little shorter from front to back, and whatever stands reaches up from its foot.
import { clamp, SHAPES, type ShapeName, type Spot } from './pitch.ts';

/** Room around the grass, in units: the boards, the goal that rises above them, and the shadow below. */
export const RIM = 0.5;
export const ABOVE = 2.15;
const BELOW = 0.2;
/** The boards stand so high. */
export const WALL = 0.42;
/** How flat the pitch may look. */
const FLATTEST = 0.6;
const STEEPEST = 0.92;

export interface Place {
  shape: ShapeName;
  /** Pixels of one unit. */
  unit: number;
  /** Height of one unit of grass, as a share of its width. */
  tilt: number;
  /** Pixels from the corner of the stage to the left end of the goal line. */
  left: number;
  top: number;
}

/** Chooses the pitch that becomes biggest, and the angle from which it fills the stage best. `shapes`: only one of these. */
export function placeIn({ width, height }: { width: number; height: number }, shapes = Object.keys(SHAPES) as ShapeName[]): Place {
  const places = shapes.map((shape) => {
    const pitch = SHAPES[shape];
    const across = pitch.width + 2 * RIM;
    const highOf = (tilt: number) => ABOVE + (pitch.depth + RIM) * tilt + BELOW;
    // In steps, so that a stage which grows by a pixel does not need a new drawing.
    const tilt = Math.floor(clamp(((height / width) * across - ABOVE - BELOW) / (pitch.depth + RIM), FLATTEST, STEEPEST) * 50) / 50;
    const unit = Math.min(width / across, height / highOf(tilt));
    return {
      shape, unit, tilt,
      left: (width - across * unit) / 2 + RIM * unit,
      top: (height - highOf(tilt) * unit) / 2 + ABOVE * unit,
      size: pitch.width * pitch.depth * tilt * unit ** 2,
    };
  });
  const { size: _, ...best } = places.reduce((a, b) => (b.size > a.size ? b : a));
  return best;
}

export const toScreen = ({ unit, tilt, left, top }: Place, { x, y }: Spot): Spot => ({ x: left + x * unit, y: top + y * unit * tilt });
export const toPitch = ({ unit, tilt, left, top }: Place, { x, y }: Spot): Spot => ({ x: (x - left) / unit, y: (y - top) / (unit * tilt) });
