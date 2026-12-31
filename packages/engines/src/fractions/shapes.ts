// Where the parts of a cake, a bar of chocolate, a window and a flower are. Screen and paper use the same places.
import { GRIDS, type Look } from './amounts.ts';

export interface PartShape {
  /** The outline of the part. */
  d: string;
  /** Its middle, for a berry or a number. */
  x: number;
  y: number;
  /** How large a thing in the middle may be. */
  room: number;
  /** Degrees, for what points outwards. */
  turn: number;
  /** Only for parts with corners. */
  box?: { x: number; y: number; width: number; height: number };
}

/** The drawing of each whole: width and height. */
export const VIEW: Record<Look, readonly [number, number]> = { cake: [200, 200], chocolate: [200, 158], window: [200, 200], flower: [200, 212] };

export const CAKE = { x: 100, y: 94, r: 82, depth: 11 };
export const FLOWER = { x: 100, y: 92, heart: 23, r: 90 };

const f = (value: number) => Math.round(value * 100) / 100;
const polar = (cx: number, cy: number, r: number, angle: number) => [f(cx + r * Math.cos(angle)), f(cy + r * Math.sin(angle))] as const;

/** A slice with straight, parallel gaps to its neighbours. The first one begins at the top. */
function slice(i: number, parts: number, gap: number): PartShape {
  const { x, y, r } = CAKE;
  const half = Math.PI / parts;
  const middle = -Math.PI / 2 + half * (2 * i + 1);
  const trim = Math.asin(gap / 2 / r);
  const [tipX, tipY] = polar(x, y, gap / 2 / Math.sin(half), middle);
  const [ax, ay] = polar(x, y, r, middle - half + trim);
  const [bx, by] = polar(x, y, r, middle + half - trim);
  const distance = parts === 2 ? r * 0.46 : r * 0.64;
  const [cx, cy] = polar(x, y, distance, middle);
  return { d: `M${tipX} ${tipY}L${ax} ${ay}A${r} ${r} 0 0 1 ${bx} ${by}Z`, x: cx, y: cy, room: Math.min(30, 2 * distance * Math.sin(half) * 0.72), turn: f((middle * 180) / Math.PI + 90) };
}

/** A petal. The first one points up. */
function petal(i: number, parts: number): PartShape {
  const { x, y, heart, r } = FLOWER;
  const angle = (i * 2 * Math.PI) / parts;
  const turn = angle - Math.PI / 2;
  const wide = Math.min(34, Math.tan(Math.PI / parts) * r * 0.74);
  const at = (along: number, across: number) => {
    const [px, py] = polar(x, y, along, turn);
    return `${f(px - Math.sin(turn) * across)} ${f(py + Math.cos(turn) * across)}`;
  };
  const inner = heart * 0.7;
  const d = `M${at(inner, -wide * 0.25)}C${at(r * 0.42, -wide * 0.8)} ${at(r * 0.56, -wide)} ${at(r * 0.72, -wide)}C${at(r * 0.92, -wide)} ${at(r, -wide * 0.55)} ${at(r, 0)}C${at(r, wide * 0.55)} ${at(r * 0.92, wide)} ${at(r * 0.72, wide)}C${at(r * 0.56, wide)} ${at(r * 0.42, wide * 0.8)} ${at(inner, wide * 0.25)}Z`;
  const [cx, cy] = polar(x, y, r * 0.7, turn);
  return { d, x: cx, y: cy, room: Math.min(30, wide * 1.35), turn: f((angle * 180) / Math.PI) };
}

const rounded = (x: number, y: number, w: number, h: number, r: number) =>
  `M${f(x + r)} ${f(y)}h${f(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${f(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${f(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${f(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

/** Fields of a grid, row by row. */
function field(i: number, parts: number, area: { x: number; y: number; width: number; height: number }, gap: number): PartShape {
  const [cols, rows] = GRIDS[parts];
  const width = (area.width - gap * (cols - 1)) / cols;
  const height = (area.height - gap * (rows - 1)) / rows;
  const box = { x: area.x + (i % cols) * (width + gap), y: area.y + Math.floor(i / cols) * (height + gap), width, height };
  const short = Math.min(width, height);
  return { d: rounded(box.x, box.y, width, height, Math.min(7, short * 0.2)), x: f(box.x + width / 2), y: f(box.y + height / 2), room: Math.min(34, short * 0.62), turn: 0, box };
}
export const CHOCOLATE = { x: 13, y: 12, width: 174, height: 126 };
export const PANES = { x: 27, y: 39, width: 146, height: 126 };

export function partsOf(look: Look, parts: number): PartShape[] {
  return Array.from({ length: parts }, (_, i) =>
    look === 'cake' ? slice(i, parts, parts > 8 ? 5 : 7) : look === 'flower' ? petal(i, parts) : field(i, parts, look === 'chocolate' ? CHOCOLATE : PANES, look === 'chocolate' ? 3 : 7),
  );
}
