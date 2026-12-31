// What lies around the car park: a garden, a beach or a city, all of it seen from above.
import { ellipse, roundRect, star, type Art, type Paint, type RampName } from '@zero1/art';
import type { Around } from './logic.ts';

export interface Room {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
interface Place {
  /** From light to deep. */
  ground: [string, string, string];
  /** Shadows on this ground. */
  shadow: string;
  /** The room above the road, below it, and the small corners beside the buttons. */
  above(a: Art, room: Room): void;
  below(a: Art, room: Room): void;
  corner(a: Art, x: number, y: number, r: number): void;
  /** Something tiny that lies on the ground here and there. */
  small(a: Art, x: number, y: number, r: number, turn: number): void;
}
const inside = ({ left, right, top, bottom }: Room) => (x: number, y: number): [number, number] => [left + (right - left) * x, top + (bottom - top) * y];
const sizeOf = ({ left, right, top, bottom }: Room) => ({ width: right - left, height: bottom - top });

/* ---------- A garden ---------- */

function tree(a: Art, x: number, y: number, r: number, color: RampName, fruit?: RampName) {
  a.dot(x + r * 0.3, y + r * 0.42, r, r * 0.96, '#0F5A4B', 0.32);
  for (const [dx, dy, size] of [[-0.42, 0.3, 0.62], [0.46, 0.3, 0.6], [0.04, -0.42, 0.64]]) a.ball(x + dx * r, y + dy * r, size * r, size * r, color, { gloss: false });
  a.ball(x, y, r * 0.62, r * 0.6, color);
  if (fruit) for (const [dx, dy] of [[-0.5, 0.1], [0.42, -0.18], [0.1, 0.52], [-0.1, -0.66], [0.72, 0.36]]) a.ball(x + dx * r, y + dy * r, r * 0.13, r * 0.13, fruit, { gloss: false });
}

function water(a: Art, x: number, y: number, rx: number, ry: number, edge: Paint) {
  a.solid(ellipse(x, y, rx + 9, ry + 9), edge, { shade: 0.05 });
  a.solid(ellipse(x, y, rx, ry), 'sky', { shade: 0.08, light: [1, 1.15] });
  a.line(`M${x - rx * 0.5} ${y - ry * 0.3}q${rx * 0.25} ${-ry * 0.16} ${rx * 0.5} 0`, '#FFFFFF', 4, 0.75);
  a.line(`M${x} ${y + ry * 0.36}q${rx * 0.2} ${-ry * 0.13} ${rx * 0.4} 0`, '#FFFFFF', 4, 0.55);
}

const garden: Place = {
  ground: ['#A9E27C', '#7CCF63', '#54B65C'],
  shadow: '#1B7256',
  above(a, room) {
    const [{ width, height }, at] = [sizeOf(room), inside(room)];
    const r = Math.min(56, width * 0.3, height * 0.32);
    tree(a, ...at(0.34, 0.34), r, 'leaf', 'coral');
    if (width > 190) tree(a, ...at(0.76, 0.6), r * 0.82, 'forest');
  },
  below(a, room) {
    const [{ width, height }, at] = [sizeOf(room), inside(room)];
    const r = Math.min(56, width * 0.3, height * 0.32);
    if (width > 170 && height > 200) {
      const [x, y] = at(0.52, 0.34);
      const rx = Math.min(105, width * 0.34);
      water(a, x, y, rx, Math.min(56, height * 0.18), 'sand');
      a.solid(ellipse(x + rx * 0.45, y - 12, rx * 0.17, rx * 0.14), 'leaf', { shade: 0.12 });
      a.dot(x + rx * 0.45, y - 14, rx * 0.06, rx * 0.06, '#FF8FBC');
    } else tree(a, ...at(0.5, 0.3), r, 'forest');
    if (height > 250) tree(a, ...at(0.3, 0.78), r, 'leaf', 'yellow');
  },
  corner: (a, x, y, r) => tree(a, x, y, r, 'forest'),
  small(a, x, y, r, turn) {
    a.dot(x + 2, y + 4, r, r * 0.9, '#0F5A4B', 0.25);
    a.flat(star(x, y, r, r * 0.55, 5, -90, 0.5), ['#FFC9DF', '#FFE08A', '#FFFFFF', '#FFB3A9'][turn % 4]);
    a.dot(x, y, r * 0.32, r * 0.32, turn % 4 === 1 ? '#FFFFFF' : '#FFD84D');
  },
};

/* ---------- A beach ---------- */

function palm(a: Art, x: number, y: number, r: number) {
  const leaf = (angle: number, long: number) => `M0 0C${long * 0.3} ${-r * 0.26} ${long * 0.8} ${-r * 0.24} ${long} 0C${long * 0.8} ${r * 0.16} ${long * 0.3} ${r * 0.2} 0 0Z|${angle}`;
  const leaves = Array.from({ length: 8 }, (_, i) => leaf(i * 45 + 12, r * (i % 2 ? 0.92 : 1.12)));
  for (const isShadow of [true, false])
    for (const [i, entry] of leaves.entries()) {
      const [d, angle] = entry.split('|');
      const [dx, dy] = isShadow ? [r * 0.2, r * 0.32] : [0, 0];
      a.group(`translate(${x + dx} ${y + dy}) rotate(${angle})`, () => {
        if (isShadow) a.flat(d, '#8E5A34', 0.32);
        else {
          a.flat(d, i % 2 ? '#2E9E5B' : '#5CC45A');
          a.line(`M${r * 0.14} 0H${r * 0.8}`, i % 2 ? '#5CC45A' : '#B7E77B', r * 0.05, 0.9);
        }
      });
    }
  for (const [dx, dy] of [[-0.13, 0.05], [0.13, 0.08], [0.01, -0.14]]) a.ball(x + dx * r, y + dy * r, r * 0.14, r * 0.14, 'bark');
}

function umbrella(a: Art, x: number, y: number, r: number, color: string, deep: string) {
  a.dot(x + r * 0.26, y + r * 0.36, r, r * 0.96, '#8E5A34', 0.32);
  a.solid(ellipse(x, y, r, r), 'snow', {
    shade: 0.07,
    inside: () => {
      for (let i = 0; i < 4; i++) {
        const [from, to] = [i * 90 + 8, i * 90 + 53].map((angle) => (angle * Math.PI) / 180);
        a.flat(`M${x} ${y}L${x + Math.cos(from) * r * 1.2} ${y + Math.sin(from) * r * 1.2}L${x + Math.cos(to) * r * 1.2} ${y + Math.sin(to) * r * 1.2}Z`, i === 0 ? deep : color);
      }
    },
  });
  a.ball(x, y, r * 0.13, r * 0.13, 'yellow', { gloss: false });
  a.shine(x - r * 0.4, y - r * 0.5, r * 0.2, r * 0.09, -38, 0.8);
}

const beach: Place = {
  ground: ['#FFF1C9', '#FBDCA0', '#EDBE74'],
  shadow: '#B07A3E',
  above(a, room) {
    const [{ width, height }, at] = [sizeOf(room), inside(room)];
    const r = Math.min(62, width * 0.32, height * 0.36);
    palm(a, ...at(width > 150 ? 0.32 : 0.45, 0.42), r);
    if (width > 150) umbrella(a, ...at(0.77, 0.6), r * 0.66, '#FF6B6B', '#E0455A');
  },
  below(a, room) {
    const [{ width, height }, at] = [sizeOf(room), inside(room)];
    const [r, isLarge] = [Math.min(50, width * 0.28, height * 0.3), width > 130 && height > 190];
    if (isLarge) water(a, ...at(0.52, 0.34), Math.min(110, width * 0.36), Math.min(58, height * 0.19), 'snow');
    else umbrella(a, ...at(0.5, 0.32), r, '#14B8A6', '#0E8F86');
    if (height > 190) {
      const [x, y] = at(0.3, 0.78);
      const towel = roundRect(x + r * 0.7, y - r * 0.1, r * 1.5, r * 0.8, 7);
      a.raw(`<path d="${towel}" fill="#8E5A34" opacity="0.25" transform="translate(3 5)"/>`);
      a.solid(towel, 'pink', { shade: 0.05, inside: () => { for (const share of [0.3, 0.72, 1.14]) a.flat(roundRect(x + r * (0.7 + share), y - r * 0.2, r * 0.16, r, 0), '#FFFFFF', 0.85); } });
      umbrella(a, x, y, r * 0.86, '#8B5CF6', '#6938D9');
    }
  },
  corner: (a, x, y, r) => palm(a, x, y, r * 1.05),
  small(a, x, y, r, turn) {
    a.dot(x + 2, y + 4, r, r * 0.9, '#8E5A34', 0.25);
    if (turn % 2) {
      a.solid(star(x, y, r * 1.15, r * 0.6, 5, -80, 0.5), 'coral', { shade: 0.1 });
      return;
    }
    a.solid(`M${x} ${y + r}L${x - r} ${y - r * 0.2}Q${x - r * 0.8} ${y - r} ${x} ${y - r}T${x + r} ${y - r * 0.2}Z`, 'cream', { shade: 0.1 });
    a.line(`M${x} ${y + r * 0.7}V${y - r * 0.6}M${x - 1} ${y + r * 0.7}L${x - r * 0.5} ${y - r * 0.4}M${x + 1} ${y + r * 0.7}L${x + r * 0.5} ${y - r * 0.4}`, '#D9AE7C', 1.8);
  },
};

/* ---------- A city ---------- */

/** A house whose roof falls to all four sides, with a chimney. The side towards the light is the brightest. */
function house(a: Art, x: number, y: number, width: number, height: number, [light, base, deep]: [string, string, string], chimney: Paint) {
  const [left, right, top, bottom, fall] = [x - width / 2, x + width / 2, y - height / 2, y + height / 2, Math.min(width * 0.3, height * 0.48)];
  const d = roundRect(left, top, width, height, 11);
  a.raw(`<path d="${d}" fill="#47249E" opacity="0.28" transform="translate(${width * 0.09} ${height * 0.14})"/>`);
  a.clip(d, () => {
    a.flat(d, base);
    a.flat(`M${left} ${top}H${right}L${right - fall} ${y}H${left + fall}Z`, light);
    a.flat(`M${left} ${bottom}H${right}L${right - fall} ${y}H${left + fall}Z`, deep);
    a.flat(`M${right} ${top}V${bottom}L${right - fall} ${y}Z`, deep, 0.55);
    for (const share of [0.3, 0.62]) {
      const [dx, dy] = [fall * share, (height / 2) * share];
      a.line(`M${left + dx} ${top + dy}H${right - dx}V${bottom - dy}H${left + dx}Z`, '#47249E', 3, 0.13);
    }
  });
  a.line(`M${left + 5} ${top + 5}L${left + fall} ${y}L${left + 5} ${bottom - 5}M${right - 5} ${top + 5}L${right - fall} ${y}L${right - 5} ${bottom - 5}M${left + fall} ${y}H${right - fall}`, '#FFFFFF', 5, 0.6);
  const [chimneyX, chimneyY] = [x + width * 0.16, y - height * 0.24];
  a.dot(chimneyX + 4, chimneyY + 6, 10, 10, '#47249E', 0.3);
  a.ball(chimneyX, chimneyY, 10, 10, chimney, { gloss: false });
  a.dot(chimneyX, chimneyY, 5, 5, '#47249E', 0.75);
}

const city: Place = {
  ground: ['#FFEBDD', '#FBD3BE', '#EDB09A'],
  shadow: '#A8604F',
  above(a, room) {
    const [{ width, height }, at] = [sizeOf(room), inside(room)];
    if (width > 190) {
      house(a, ...at(0.3, 0.4), Math.min(130, width * 0.44), Math.min(110, height * 0.6), ['#FF9C90', '#F07478', '#D9536A'], 'cream');
      house(a, ...at(0.78, 0.52), Math.min(100, width * 0.32), Math.min(84, height * 0.46), ['#7FE8DB', '#3CC9B9', '#1BA395'], 'yellow');
    } else house(a, ...at(0.5, 0.42), width * 0.72, Math.min(110, height * 0.55), ['#FF9C90', '#F07478', '#D9536A'], 'cream');
  },
  below(a, room) {
    const [{ width, height }, at] = [sizeOf(room), inside(room)];
    const r = Math.min(40, width * 0.26, height * 0.24);
    if (height > 230) house(a, ...at(0.48, 0.28), Math.min(170, width * 0.66), Math.min(112, height * 0.34), ['#C6B0FF', '#A282F5', '#7F57DF'], 'coral');
    else tree(a, ...at(0.5, 0.36), r, 'leaf');
    if (height > 230) tree(a, ...at(width > 230 ? 0.22 : 0.4, 0.77), r, 'leaf');
    if (height > 230 && width > 230) house(a, ...at(0.7, 0.76), Math.min(110, width * 0.4), Math.min(86, height * 0.27), ['#FFE08A', '#FFC04D', '#EE9A35'], 'cream');
  },
  corner: (a, x, y, r) => tree(a, x, y, r, 'leaf'),
  small(a, x, y, r) {
    // A round plate over a drain: one more Zero.
    a.dot(x, y, r, r, '#C98A7C');
    a.dot(x - 0.6, y - 1.2, r * 0.8, r * 0.8, '#E9B7A6');
    a.line(`M${x - r * 0.4} ${y - 1}h${r * 0.8}M${x} ${y - 1 - r * 0.4}v${r * 0.8}`, '#C98A7C', 2.4);
  },
};

export const PLACES: Record<Around, Place> = { garden, beach, city };
