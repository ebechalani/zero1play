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
  const slim = clamp(short * 0.15, least, 118);
  const max = Math.max(300, short * 0.46) * scale;
  const [above, beside] = [
    { x: gap / 2, y: slim + gap, width: width - gap, height: height - slim - 1.5 * gap },
    { x: slim + gap, y: gap / 2, width: width - slim - 1.5 * gap, height: height - gap },
  ].map((box) => ({ box, grid: fitGrid({ count, ...box, gap, max }) }));
  const isUpright = beside.grid.width > above.grid.width * 1.12;
  const grid = isUpright ? beside.grid : above.grid;
  // On a tall screen there is room left over: half of it is for the strip, which can be seen better then.
  const spare = above.box.height - grid.rows * grid.width - (grid.rows - 1) * grid.gap;
  const band = isUpright ? slim : clamp(slim + spare * 0.5, slim, Math.max(slim, Math.min(118, width / 3)));
  const box = isUpright ? beside.box : { ...above.box, y: band + gap, height: height - band - 1.5 * gap };
  const long = Math.min(band * 2.7, isUpright ? height : width);

  // Upright the strip stands next to the things, not at the far edge.
  const across = grid.cols * grid.width + (grid.cols - 1) * grid.gap;
  const [left, top] = isUpright ? [Math.max(0, box.x + (box.width - across) / 2 - band - 1.5 * gap), (height - long) / 2] : [(width - long) / 2, gap / 2];

  const captionHeight = clamp(height * (width < height ? 0.18 : 0.16), 56, 116);
  const pad = clamp(short * 0.03, 6, 26);
  const others = count - 1;
  const rest = height - captionHeight - 3 * gap;
  /** The others in a box: in one row whenever that does not make them much smaller. */
  const side = (into: Box) => {
    const limits = { width: into.width - 2 * pad, height: into.height - 2 * pad, gap: pad / 2, max: grid.width };
    const best = fitGrid({ count: others, ...limits });
    const inRow = Math.min((limits.width - (others - 1) * limits.gap) / others, limits.height, grid.width);
    return { into, inside: inRow > best.width * 0.7 ? { ...best, cols: others, rows: 1, width: inRow, height: inRow } : best };
  };
  const [beneath, next] = [side({ x: gap / 2, y: gap, width: width - gap, height: rest * 0.62 }), side({ x: gap, y: gap, width: (width - 3 * gap) * 0.74, height: rest })];
  /** One row looks best, and the one that leaves must not be much smaller than the others. */
  const worth = ({ inside: { rows, width: size } }: typeof next, forOdd: number) => Math.min(size, forOdd * 1.1) * (rows === 1 ? 1.35 : 1);
  const isWide = worth(next, width - next.into.width - 3 * gap) > worth(beneath, rest * 0.38 - 2 * gap);
  const { into: groupBox, inside } = isWide ? next : beneath;
  const [matWidth, matHeight] = [inside.cols * inside.width + (inside.cols - 1) * inside.gap + 2 * pad, inside.rows * inside.width + (inside.rows - 1) * inside.gap + 2 * pad];
  // Below each other, or side by side with the one that leaves. Its box holds the hand that waves, too.
  const matTop = isWide ? groupBox.y + (rest - matHeight) / 2 : gap;
  const captionTop = isWide ? height - captionHeight - gap : matTop + Math.max(matHeight, Math.min(groupBox.height, matHeight + 3 * gap)) + 1.5 * gap;
  const oddBox: Box = isWide
    ? { x: groupBox.x + groupBox.width + gap, y: gap, width: width - groupBox.width - 3 * gap, height: rest }
    : { x: 0, y: captionTop + captionHeight + gap, width, height: height - captionTop - captionHeight - 2 * gap };
  const oddSize = Math.min(inside.width, oddBox.width * 0.86, oddBox.height * 0.94);
  return {
    size: grid.width,
    places: spotsIn(grid, count, box, 1),
    strip: { x: left, y: top, width: isUpright ? band : long, height: isUpright ? long : band, isUpright },
    group: spotsIn(inside, others, { x: groupBox.x, y: matTop, width: groupBox.width, height: matHeight }, inside.width / grid.width),
    mat: { x: groupBox.x + (groupBox.width - matWidth) / 2, y: matTop, width: matWidth, height: matHeight },
    odd: { x: oddBox.x + (oddBox.width - oddSize) / 2, y: oddBox.y + (oddBox.height - oddSize) / 2, scale: oddSize / grid.width },
    caption: { x: gap / 2, y: captionTop, width: width - gap, height: captionHeight },
  };
}
