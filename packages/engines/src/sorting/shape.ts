// The measures of a basket, seen a little from above. A basket is 100 high, whatever its size
// on the screen is, so that the same few drawings do for all screens.
import { clamp } from '../kit/pictures.ts';

export const HEIGHT = 100;

export interface BasketShape {
  width: number;
  /** Thickness of the rim. */
  rim: number;
  /** The mouth, a Zero lying down: its middle and its radii, measured along the middle of the rim. */
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** Half of the width of the bottom, and where it touches the ground. */
  base: number;
  ground: number;
}

/** `aspect` is the width of the basket divided by its height. Things that stand in it take the room above the mouth. */
export function basketShape(aspect: number): BasketShape {
  const width = HEIGHT * aspect;
  const rim = clamp(width * 0.075, 7, 9.5);
  const rx = width / 2 - rim * 1.3;
  return { width, rim, x: width / 2, y: 40, rx, ry: Math.min(rx * 0.3, 13), base: rx * 0.84, ground: HEIGHT - rim * 1.1 };
}

/** A place for one thing in the basket. */
interface Spot {
  /** The upper left corner. */
  x: number;
  y: number;
  /** Degrees. */
  tilt: number;
  /** 0 stands in front of the others. */
  row: number;
}

interface Spots {
  /** Things are square. */
  size: number;
  spots: Spot[];
}

/** Nothing in a basket is larger than this. */
const LARGEST = 45;
/** From one thing to the next, and from one row to the row behind it, measured in things. The rest is covered. */
const [BESIDE, BEHIND] = [0.68, 0.56];

interface Row {
  /** Steps from the middle of the basket, those in the middle first. */
  steps: number[];
}

/** Rows further back look through the gaps of the row before them, like people in a photograph. */
function rowsOf(count: number, rows: number): Row[] {
  let [before, shift] = [0, 0];
  return Array.from({ length: rows }, (_, row) => {
    const inRow = Math.ceil((count - row) / rows);
    if (row > 0 && inRow % 2 === before % 2) shift += shift > 0 ? -0.5 : 0.5;
    before = inRow;
    const steps = Array.from({ length: inRow }, (_, i) => i - (inRow - 1) / 2).sort((a, b) => Math.abs(a) - Math.abs(b));
    return { steps: steps.map((step) => step + shift) };
  });
}

/** Where `count` things stand: in one row, two or three, whatever makes them largest. The front row is filled first. */
export function spotsIn({ x, y, rx, ry, rim }: BasketShape, count: number): Spots {
  /** The front rim curves upwards at the sides, and hides the feet of everything behind it. */
  const feetAt = (away: number) => y + ry * (0.35 + 0.65 * Math.sqrt(1 - Math.min(1, away / rx) ** 2)) + rim * 0.2;
  const across = 2 * (rx - rim * 0.3);
  const plans = [1, 2, 3].filter((rows) => rows <= count).map((rows) => {
    const places = rowsOf(count, rows);
    const steps = places.flatMap((row) => row.steps);
    const [from, to] = [Math.min(...steps), Math.max(...steps)];
    const size = Math.min(LARGEST, across / (1 + (to - from) * BESIDE), (feetAt(0) - 3) / (1 + (rows - 1) * BEHIND));
    // As far apart as the mouth allows, but always one group.
    const step = to > from ? Math.min(size * 0.98, (across - size) / (to - from)) : 0;
    const spots = places.flatMap((row, i) =>
      row.steps.map((at): Spot => {
        const away = (at - (from + to) / 2) * step;
        return { x: x + away - size / 2, y: feetAt(Math.abs(away)) - size * (1 + i * BEHIND), tilt: (away / rx) * 9, row: i };
      }),
    );
    return { size, spots };
  });
  // One row less is worth a little.
  return plans.reduce((best, plan) => (plan.size > best.size * 1.05 ? plan : best));
}
