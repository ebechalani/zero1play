// Where everything stands, in pixels. Without a screen, so that a test can try every stage.
import type { Size } from '@zero1/engine-sdk';

/** How much of its width a round thing shows of its depth: we look at the table a little from above. */
export const SLOPE = 0.24;
/** Of a stick, as a share of the widest ring. */
const STICK = 0.13;

export interface RingShape {
  /** Outer width. */
  width: number;
  /** Height of the tube: rings of a tower lie so far above each other. */
  step: number;
  /** Half of the width of the hole where it is narrowest. */
  hole: number;
}

export interface Plan {
  /** The middle of each stick. */
  xs: number[];
  /** Where the feet of the sticks are, their upper ends, and where a ring floats that is in hand. */
  floor: number;
  top: number;
  hover: number;
  /** Width of one place, and of a stick. */
  col: number;
  stick: number;
  /** The widest ring. */
  ring: RingShape;
  /** The board below the sticks: its upper face, and how thick it is. */
  board: { left: number; width: number; depth: number; thick: number };
  /** The tower to copy: the middle and the foot of its stick, its size compared with the others, and the box around it. */
  model: { x: number; floor: number; scale: number; box: { left: number; top: number; width: number; height: number }; hasShelf: boolean } | null;
  /** The buttons: a column at the left, or a row below. */
  tools: { isRow: boolean; left: number; top: number; width: number; height: number };
  /** The last words: above the sticks, or where the buttons were when the model stands there. */
  words: { left: number; top: number; width: number; height: number };
}

/** Half of the height of a lying ring as we see it. */
export const halfHeight = ({ width, step, hole }: RingShape) => (width / 4 + hole / 2) * SLOPE + Math.hypot((width / 4 - hole / 2) * SLOPE, step / 2);

const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
/** The smallest size of a model above the sticks, and the height of the shelf on which it stands. */
const SMALL = 0.62;
const SHELF = 16;
/** More height than this share of the width looks like a barrel. */
const THICK = 0.37;

/** How wide rings of a row of sticks can be, and how high, in a box. */
function fit(width: number, height: number, count: number) {
  const col = width / 3;
  const wide = Math.min(col * 0.9, 300);
  // From above: a floating ring, a gap, the sticks, half of the board, its thickness and its shadow.
  const depth = wide * (SLOPE + 0.12);
  const thick = between(wide * 0.13, 10, 26);
  const fixed = wide * SLOPE * 1.15 + depth / 2 + thick + 12;
  const step = Math.min(wide * THICK, (height - fixed) / (count + 1.95));
  // Flat rings on a low stage are not wider than they need to be.
  const ringWidth = Math.min(wide, step * 5.4);
  return { col: Math.min(col, ringWidth * 1.16), width: ringWidth, step, depth: ringWidth * (SLOPE + 0.12), thick: Math.min(thick, between(ringWidth * 0.13, 10, 26)) };
}
type Fit = ReturnType<typeof fit>;

const poleHeight = (count: number, step: number) => (count + 0.55) * step;
const heightOf = (count: number, { width, step, depth, thick }: Fit) => poleHeight(count, step) + step * 1.15 + width * SLOPE * 1.15 + depth / 2 + thick;

export function planTable({ width, height }: Size, count: number, hasModel: boolean, scale = 1): Plan {
  const isRow = width < height * 1.3;
  const tool = between(Math.min(width, height) * 0.13 * scale, 56, 84);
  const room = isRow ? { left: 0, width, height: height - tool - 8 } : { left: tool + 12, width: width - tool - 12, height };

  // The model stands beside the sticks, or above them on a phone. Whatever makes bigger rings is better.
  const share = 0.9;
  const beside = hasModel ? fit((room.width * 3) / (3 + share * 1.42), room.height, count) : fit(room.width, room.height, count);
  const isTall = hasModel && room.width < room.height * 1.05;
  const above = isTall ? fit(room.width, room.height, count + (count + 3.4) * SMALL) : null;
  const isAbove = above !== null && above.step * above.width > beside.step * beside.width;
  const size = isAbove ? above : beside;
  const { col, step, depth, thick } = size;
  const ring: RingShape = { width: size.width, step, hole: size.width * STICK * 0.62 };

  const low = heightOf(count, size);
  const modelHeightFor = (scale: number) => ((count + 1.75) * step + ring.width * SLOPE * 1.5) * scale;
  // Room that is left makes the model as big as the others.
  const modelScale = isAbove ? between((room.height - low - SHELF) / modelHeightFor(1), SMALL, 1) : share;
  const modelWidth = hasModel ? size.width * modelScale * 1.36 : 0;
  const modelHeight = hasModel ? modelHeightFor(modelScale) : 0;
  const gap = isAbove ? 0 : hasModel ? col * 0.12 : 0;
  const total = { width: 3 * col + (isAbove ? 0 : gap + modelWidth), height: low + (isAbove ? modelHeight + SHELF : 0) };
  const left = room.left + (room.width - total.width) / 2;
  const free = room.height - total.height;
  // On a tall stage the board stands on the ground, and the model in the middle of what is left.
  const isTallRoom = room.width < room.height;
  const bottom = room.height - (isTallRoom ? Math.min(free / 2, 20) : free / 2);
  const floor = bottom - thick - depth / 2 - 4;
  const top = floor - poleHeight(count, step);

  const tableMiddle = left + col * 1.5;
  const box = isAbove
    ? { left: tableMiddle - modelWidth / 2, top: Math.max(0, (bottom - low - SHELF - modelHeight) / 2), width: modelWidth, height: modelHeight }
    : { left: left + 3 * col + gap, top: bottom - modelHeight, width: modelWidth, height: modelHeight };
  const hover = top - halfHeight(ring) - step * 0.12;
  return {
    xs: [0, 1, 2].map((i) => left + col * (i + 0.5)),
    floor,
    top,
    hover,
    col,
    stick: size.width * STICK,
    ring,
    board: { left: left + col * 0.01, width: col * 2.98, depth, thick },
    model: hasModel ? { x: box.left + box.width / 2, floor: box.top + box.height - (step * 0.5 + ring.width * SLOPE * 0.62) * modelScale, scale: modelScale, box, hasShelf: isAbove } : null,
    tools: isRow ? { isRow, left: 0, top: height - tool, width, height: tool } : { isRow, left: 0, top: 0, width: tool, height },
    words: isAbove && isRow ? { left: 0, top: height - tool * 1.6, width, height: tool * 1.6 } : { left, top: 0, width: 3 * col, height: hover + step * 0.6 },
  };
}

/** Outer widths of the rings of a moving tower, the biggest first, as shares of the widest. All rings to copy are equally wide. */
export const shareOf = (place: number, count: number, isMoving: boolean) => (isMoving ? 1 - place * Math.min(0.2, 0.56 / Math.max(1, count - 1)) : 1);
