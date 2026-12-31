// Turns a maze into hedges, corals or toy blocks: paths for a few layers of paint, 100 units from place to place.
import { createRng } from '@zero1/core';
import { beside, isOpen, type Maze, type View } from './maze.ts';
import type { Look } from './logic.ts';

const UNIT = 100;
/** How thick a wall is. */
export const THICK = 27;

/** A wall that goes straight on, from one corner of the grid to another. */
export interface Line {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** All walls as the screen shows them, each as long as it goes straight on. */
export function wallLines(maze: Maze, view: View): Line[] {
  const { cols, rows } = view;
  const has = (x: number, y: number, shown: number) => {
    const place = view.placeAt(x, y);
    const heading = view.headingFrom(shown);
    return place === null || beside(maze, place, heading) === null || !isOpen(maze, place, heading);
  };
  const lines: Line[] = [];
  const collect = (count: number, along: number, isWall: (line: number, i: number) => boolean, toLine: (line: number, from: number, to: number) => Line) => {
    for (let line = 0; line <= count; line++) {
      for (let from = 0; from < along; from++) {
        if (!isWall(line, from)) continue;
        let to = from + 1;
        while (to < along && isWall(line, to)) to++;
        lines.push(toLine(line, from, to));
        from = to;
      }
    }
  };
  collect(rows, cols, (y, x) => (y < rows ? has(x, y, 0) : has(x, y - 1, 2)), (y, from, to) => ({ x1: from, y1: y, x2: to, y2: y }));
  collect(cols, rows, (x, y) => (x < cols ? has(x, y, 3) : has(x - 1, y, 1)), (x, from, to) => ({ x1: x, y1: from, x2: x, y2: to }));
  return lines;
}

const n = (value: number) => Math.round(value * 10) / 10;
const circle = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;
/** A leaf: narrow, and turned in some direction. */
function leaf(x: number, y: number, r: number, angle: number) {
  const [dx, dy] = [Math.cos(angle) * r, Math.sin(angle) * r];
  const arc = `${n(r)} ${n(r * 0.52)} ${Math.round((angle * 180) / Math.PI)} 1 0`;
  return `M${n(x - dx)} ${n(y - dy)}a${arc} ${n(2 * dx)} ${n(2 * dy)}a${arc} ${n(-2 * dx)} ${n(-2 * dy)}Z`;
}
const bar = (x: number, y: number, w: number, h: number, r: number) =>
  `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(-(w - 2 * r))}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(-(h - 2 * r))}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

/** The same shape is painted several times, one above the other: shadow, side and top. */
export interface WallShape {
  /** One shape for each colour of the wall. */
  bodies: string[];
  /** Light that falls on the top. */
  shine: string;
  /** Small things on it, one path for each colour: leaves in the shade, petals and their middle, or the dots on the corals. */
  details: string[];
}

export function wallShape(lines: readonly Line[], look: Look, seed: number): WallShape {
  const rng = createRng(seed);
  const wobble = (by: number) => (rng.next() - 0.5) * 2 * by;
  if (look === 'blocks') return blockShape(lines);

  const isHedge = look === 'hedge';
  const [pitch, radius, uneven] = isHedge ? [15, 13.6, 2.4] : [19, 13.2, 3.4];
  const shape: WallShape = { bodies: ['', ''], shine: '', details: ['', '', ''] };
  let since = 0;
  for (const { x1, y1, x2, y2 } of lines) {
    const length = Math.hypot(x2 - x1, y2 - y1) * UNIT;
    const count = Math.round(length / pitch);
    // Every coral has its own colour.
    const body = !isHedge && rng.next() < 0.36 ? 1 : 0;
    for (let i = 0; i <= count; i++) {
      const isEnd = i === 0 || i === count;
      const x = (x1 + ((x2 - x1) * i) / count) * UNIT + wobble(isEnd ? 0.5 : 2);
      const y = (y1 + ((y2 - y1) * i) / count) * UNIT + wobble(isEnd ? 0.5 : 2);
      const r = radius + wobble(uneven);
      shape.bodies[body] += circle(x, y, r);
      if (isHedge) {
        shape.shine += leaf(x - 4 + wobble(4), y - 5 + wobble(3), 5.4 + wobble(1), wobble(1.5)) + (rng.next() < 0.6 ? leaf(x + 3 + wobble(5), y - 3 + wobble(4), 4.2, wobble(1.5)) : '');
        shape.details[0] += leaf(x + 3 + wobble(4), y + 6 + wobble(3), 5 + wobble(1), wobble(1.5));
        // Two flowers never touch each other.
        if (since++ > 4 && rng.next() < 0.2) {
          const [fx, fy] = [x + wobble(3), y + wobble(3)];
          for (let petal = 0; petal < 5; petal++) shape.details[1] += circle(fx + Math.cos(petal * 1.257) * 4.8, fy + Math.sin(petal * 1.257) * 4.8, 3.7);
          shape.details[2] += circle(fx, fy, 2.8);
          since = 0;
        }
        continue;
      }
      // Corals have buds at their sides, and pale dots in little groups.
      if (i % 2 === 1 && !isEnd) {
        const side = rng.next() < 0.5 ? -1 : 1;
        const [bx, by] = [x + (y1 === y2 ? wobble(4) : side * (r + 1)), y + (y1 === y2 ? side * (r + 1) : wobble(4))];
        shape.bodies[body] += circle(bx, by, 6.4);
        shape.shine += circle(bx - 1.5, by - 2, 2.2);
      }
      shape.shine += leaf(x - r * 0.3, y - r * 0.42, 4.6, -0.6);
      for (let dot = 0; dot < 3; dot++) shape.details[0] += circle(x + 2 + wobble(8), y + 2 + wobble(7), 1.7);
    }
  }
  return shape;
}

/** Ones between Zeros: a coloured bar for every piece of wall, and a ball where they meet. */
function blockShape(lines: readonly Line[]): WallShape {
  const shape: WallShape = { bodies: ['', '', ''], shine: '', details: [] };
  const corners = new Set<string>();
  const half = THICK / 2;
  for (const { x1, y1, x2, y2 } of lines) {
    for (let i = 0; i < x2 - x1 + (y2 - y1); i++) {
      const [x, y, isFlat] = x2 > x1 ? [x1 + i, y1, true] : [x1, y1 + i, false];
      corners.add(`${x},${y}`).add(isFlat ? `${x + 1},${y}` : `${x},${y + 1}`);
      const [left, top] = [x * UNIT, y * UNIT];
      shape.bodies[(x * 2 + y + (isFlat ? 0 : 1)) % 3 === 0 ? 1 : 0] += isFlat ? bar(left + 13, top - half + 2, UNIT - 26, THICK - 4, 9) : bar(left - half + 2, top + 13, THICK - 4, UNIT - 26, 9);
      shape.shine += isFlat ? bar(left + 24, top - 7.5, 34, 5, 2.5) : bar(left - 7.5, top + 24, 5, 30, 2.5);
    }
  }
  for (const corner of corners) {
    const [x, y] = corner.split(',').map((value) => Number(value) * UNIT);
    shape.bodies[2] += circle(x, y, 17.5);
    shape.shine += circle(x - 6, y - 7, 4.4);
  }
  return shape;
}
