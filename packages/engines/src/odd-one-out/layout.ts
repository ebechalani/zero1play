// Where everything is, in pixels: while there is something to find, and when it was found.
import { fitGrid, type Grid } from '@zero1/engine-sdk';

export interface Spot {
  /** Of the upper left corner. */
  x: number;
  y: number;
  /** Share of the usual size. */
  scale: number;
}
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface Room {
  /** Of one thing. All of them are round. */
  size: number;
  places: Spot[];
  /** Shows what there is to do, and later the sign. */
  strip: Box & { isUpright: boolean };
  /** The others together, the capsule around them, and the one that leaves. */
  group: Spot[];
  mat: Box;
  odd: Spot;
  caption: Box;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** The places of a grid in a box. A last row with fewer things stands in the middle. */
function spotsIn(grid: Grid, count: number, box: Box, scale: number): Spot[] {
  const { cols, rows, width: size, gap } = grid;
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, count - row * cols);
    return {
      x: box.x + (box.width - inRow * size - (inRow - 1) * gap) / 2 + (i % cols) * (size + gap),
      y: box.y + (box.height - rows * size - (rows - 1) * gap) / 2 + row * (size + gap),
      scale,
    };
  });
}

/** `least` is the smallest height of the strip: a button in it needs more than a sign. */
export function planRoom({ width, height, count, scale, least }: { width: number; height: number; count: number; scale: number; least: number }): Room {
  const short = Math.min(width, height);
  const gap = clamp(short * 0.03, 8, 30);
  const band = clamp(short * 0.15, least, 118);
  const max = Math.max(300, short * 0.46) * scale;
  const [above, beside] = [
    { x: gap / 2, y: band + gap, width: width - gap, height: height - band - 1.5 * gap },
    { x: band + gap, y: gap / 2, width: width - band - 1.5 * gap, height: height - gap },
  ].map((box) => ({ box, grid: fitGrid({ count, ...box, gap, max }) }));
  const isUpright = beside.grid.width > above.grid.width * 1.12;
  const { box, grid } = isUpright ? beside : above;
  const long = Math.min(band * 2.7, isUpright ? height : width);

  const captionHeight = clamp(height * 0.16, 52, 126);
  const isWide = width > height * 1.1;
  const pad = clamp(short * 0.03, 6, 26);
  const others = count - 1;
  const rest = height - captionHeight - 3 * gap;
  const groupBox: Box = isWide ? { x: gap, y: gap, width: (width - 3 * gap) * 0.72, height: rest } : { x: gap / 2, y: gap, width: width - gap, height: rest * 0.62 };
  const inside = fitGrid({ count: others, width: groupBox.width - 2 * pad, height: groupBox.height - 2 * pad, gap: pad / 2, max: grid.width });
  const [matWidth, matHeight] = [inside.cols * inside.width + (inside.cols - 1) * inside.gap + 2 * pad, inside.rows * inside.width + (inside.rows - 1) * inside.gap + 2 * pad];
  const oddBox: Box = isWide
    ? { x: groupBox.x + groupBox.width + gap, y: gap, width: width - groupBox.width - 3 * gap, height: rest }
    : { x: 0, y: gap + groupBox.height + captionHeight + 1.5 * gap, width, height: height - groupBox.height - captionHeight - 3 * gap };
  // Room beside it for the hand that waves.
  const oddSize = Math.min(inside.width, oddBox.width * 0.8, oddBox.height * 0.94);
  return {
    size: grid.width,
    places: spotsIn(grid, count, box, 1),
    strip: isUpright ? { x: 0, y: (height - long) / 2, width: band, height: long, isUpright } : { x: (width - long) / 2, y: gap / 2, width: long, height: band, isUpright },
    group: spotsIn(inside, others, groupBox, inside.width / grid.width),
    mat: { x: groupBox.x + (groupBox.width - matWidth) / 2, y: groupBox.y + (groupBox.height - matHeight) / 2, width: matWidth, height: matHeight },
    odd: { x: oddBox.x + (oddBox.width - oddSize) / 2, y: oddBox.y + (oddBox.height - oddSize) / 2, scale: oddSize / grid.width },
    caption: { x: gap / 2, y: isWide ? height - captionHeight - gap : gap + groupBox.height + gap / 2, width: width - gap, height: captionHeight },
  };
}
