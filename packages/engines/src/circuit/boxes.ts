// Boxes in lines, one line below the other, and a second stack of lines beside them.
export interface Size {
  width: number;
  height: number;
}
export interface Box extends Size {
  x: number;
  y: number;
}
/** Lines from top to bottom, each from left to right. What is not there is null. */
export type Lines = (Size | null)[][];
export interface Option {
  main: Lines;
  side?: Lines;
  /** Makes this arrangement less welcome. */
  cost?: number;
}

/** Between two boxes in a line, and between the two stacks, in gaps. */
const [INLINE, ASIDE] = [1.4, 1.6];

/** The arrangement that has the shape of the stage most of all. Null: none of them fits. */
export function fitBest<T extends Option>(options: readonly T[], room: Size, gap: number, isLast: boolean): { option: T; boxes: Map<Size, Box>; score: number } | null {
  let best: { option: T; main: Size[][]; side: Size[][]; score: number } | null = null;
  for (const option of options) {
    const [main, side] = [present(option.main), present(option.side ?? [])];
    const [a, b] = [sizeOf(main, gap), sizeOf(side, gap)];
    const total = { width: a.width + (b.width > 0 ? gap * ASIDE + b.width : 0), height: Math.max(a.height, b.height) };
    if (!isLast && (total.width > room.width || total.height > room.height)) continue;
    const score = -Math.abs(total.width / room.width - total.height / room.height) - (option.cost ?? 0);
    if (!best || score > best.score) best = { option, main, side, score };
  }
  if (!best) return null;
  const { option, main, side, score } = best;
  const boxes = new Map<Size, Box>();
  if (side.length === 0) spread(main, { x: 0, ...room }, gap, boxes);
  else {
    // What is left over goes to the edges, and a little of it between the two stacks.
    const [a, b] = [sizeOf(main, gap), sizeOf(side, gap)];
    const spare = Math.max(0, room.width - a.width - b.width - gap * ASIDE);
    const air = Math.min(spare * 0.3, gap * 3);
    const left = (spare - air) / 2;
    spread(main, { x: left, width: a.width, height: room.height }, gap, boxes);
    spread(side, { x: left + a.width + air + gap * ASIDE, width: b.width, height: room.height }, gap, boxes);
  }
  return { option, boxes, score };
}

const present = (lines: Lines): Size[][] => lines.map((line) => line.filter((box) => box !== null)).filter((line) => line.length > 0);
const sizeOfLine = (line: Size[], gap: number): Size => ({ width: line.reduce((sum, box) => sum + box.width, (line.length - 1) * gap * INLINE), height: Math.max(...line.map((box) => box.height)) });
function sizeOf(lines: Size[][], gap: number): Size {
  const sizes = lines.map((line) => sizeOfLine(line, gap));
  return { width: Math.max(0, ...sizes.map(({ width }) => width)), height: sizes.reduce((sum, { height }) => sum + height, Math.max(0, lines.length - 1) * gap) };
}

/** Every line in the middle, and what is left over between the lines and at the edges. */
function spread(lines: Size[][], room: Size & { x: number }, gap: number, boxes: Map<Size, Box>) {
  const sizes = lines.map((line) => sizeOfLine(line, gap));
  const spare = Math.max(0, room.height - sizeOf(lines, gap).height);
  const between = gap + Math.min(gap * 1.5, spare / (lines.length + 1));
  let y = (room.height - sizes.reduce((sum, { height }) => sum + height, (lines.length - 1) * between)) / 2;
  lines.forEach((line, i) => {
    const wide = line.reduce((sum, box) => sum + box.width, 0);
    const space = Math.min(gap * 3, Math.max(gap * INLINE, (room.width - wide) / (line.length + 1)));
    let x = room.x + (room.width - wide - (line.length - 1) * space) / 2;
    for (const box of line) {
      boxes.set(box, { ...box, x, y: y + (sizes[i].height - box.height) / 2 });
      x += box.width + space;
    }
    y += sizes[i].height + between;
  });
}
