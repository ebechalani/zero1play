// The little room or garden behind everything. It is quiet, because the question stands in front of it.
import { draw, ellipse, mix, RAMPS, roundRect, type Art } from '@zero1/art';
import type { Rect } from './layout.ts';

/** Where the floor begins, above the line on which things stand. */
export const HORIZON = -58;

interface Tint {
  wall: [top: string, bottom: string];
  dots: string;
  floor: [top: string, bottom: string];
  rug: [outer: string, middle: string, inner: string];
}
const TINTS: Tint[] = [
  { wall: ['#CDEBFF', '#E9F7FF'], dots: '#B3DDFA', floor: ['#EBCB9C', '#F9E3BE'], rug: ['#7DD9CD', '#B9F1E8', '#E4FCF7'] },
  { wall: ['#FFE0D4', '#FFF1EA'], dots: '#FFCDBC', floor: ['#D9C7EE', '#EFE5FB'], rug: ['#93B8FF', '#C9DCFF', '#EAF2FF'] },
  { wall: ['#D8F2CF', '#EFFAE9'], dots: '#C2E7B5', floor: ['#EBCB9C', '#F9E3BE'], rug: ['#FFB0CC', '#FFD5E4', '#FFEFF5'] },
  { wall: ['#E3DAFF', '#F4F0FF'], dots: '#D2C5FB', floor: ['#EBCB9C', '#F9E3BE'], rug: ['#FFD166', '#FFE8AE', '#FFF7E0'] },
];

function windowOn(a: Art, x: number, y: number, size: number) {
  a.solid(roundRect(x - 7, y - 7, size + 14, size * 1.06 + 14, 16), 'snow', { shade: 0.06 });
  const pane = roundRect(x, y, size, size * 1.06, 10);
  a.clip(pane, () => {
    a.raw(`<path d="${pane}" fill="${a.linear([[0, '#8FD3FF'], [1, '#D6F1FF']])}"/>`);
    a.dot(x + size * 0.3, y + size * 0.34, size * 0.13, size * 0.13, '#FFE08A');
    a.dot(x + size * 0.36, y + size * 1.1, size * 0.5, size * 0.3, '#A9DE95');
    a.dot(x + size * 0.9, y + size * 1.14, size * 0.5, size * 0.38, '#8ED07F');
  });
  a.raw(`<rect x="${x + size / 2 - 3}" y="${y}" width="6" height="${size * 1.06}" fill="#F1F5FF"/>`);
}

/** A framed picture of the two friends: a Zero and a One. */
function pictureOn(a: Art) {
  a.solid(roundRect(0, 0, 84, 66, 14), 'yellow', { shade: 0.08 });
  a.raw(`<path d="${roundRect(9, 9, 66, 48, 8)}" fill="#FFF9EC"/>`);
  a.ring(28, 33, 11, 14, 7, 'turquoise');
  a.pill(49, 18, 11, 30, 'coral', { shade: 0.06 });
}

function cloud(a: Art, x: number, y: number, size: number) {
  for (const [dx, dy, r] of [[-0.9, 0.1, 0.55], [0, -0.2, 0.8], [0.9, 0.12, 0.5]]) a.dot(x + dx * size, y + dy * size, r * size, r * size * 0.8, '#FFFFFF', 0.85);
}

function inside(a: Art, { x, y, width, height }: Rect, free: Rect, { wall, dots, floor, rug }: Tint) {
  const bottom = y + height;
  a.raw(`<rect x="${x}" y="${y}" width="${width}" height="${HORIZON - y + 1}" fill="${a.linear([[0, wall[0]], [1, wall[1]]])}"/>`);
  // Small Zeros on the wallpaper.
  for (let row = 0, at = HORIZON - 40; at > y - 10; row++, at -= 34) {
    for (let column = -Math.ceil(width / 80); column <= width / 80; column++) a.dot(column * 40 + (row % 2) * 20, at, 3.4, 4.2, dots);
  }
  // Only where nobody ever stands: above everything, or beside it.
  const above = free.y - y;
  const beside = free.x - x;
  if (above > 78 || beside > 104) {
    const size = above > 78 ? Math.min(74, above - 34) : 74;
    const margin = above > 78 ? Math.max(26, width * 0.08) : (beside - size) / 2;
    const top = above > 78 ? y + (above - size * 1.06) / 2 : HORIZON - 178;
    windowOn(a, x + margin, top, size);
    a.group(`translate(${x + width - margin - size * 1.1} ${top + size * 0.1}) scale(${size / 76})`, () => pictureOn(a));
  }
  a.raw(`<rect x="${x}" y="${HORIZON}" width="${width}" height="${bottom - HORIZON}" fill="${a.linear([[0, floor[0]], [0.7, floor[1]]])}"/>`);
  // Boards that run towards us.
  for (let i = -7; i <= 7; i++) a.line(`M${i * 46} ${HORIZON}L${i * 78} ${bottom}`, mix(floor[0], '#8E5A34', 0.22), 2, 0.35);
  a.raw(`<rect x="${x}" y="${HORIZON - 13}" width="${width}" height="14" fill="${a.linear([[0, '#FFFFFF'], [1, '#E3EAFB']])}"/>`);
  const reach = Math.min(width / 2 - 20, 236);
  a.shadow(4, 16, reach + 10, 50, 0.16);
  rug.forEach((color, i) => a.raw(`<path d="${ellipse(0, 10, reach - i * reach * 0.13, 44 - i * 8)}" fill="${color}"/>`));
}

function outside(a: Art, { x, y, width, height }: Rect) {
  const bottom = y + height;
  a.raw(`<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${a.linear([[0, '#9BDBFF'], [0.7, '#E2F6FF']])}"/>`);
  cloud(a, x + width * 0.16, y + 44, 26);
  cloud(a, x + width * 0.86, y + 66, 20);
  a.dot(-width * 0.3, HORIZON + 40, width * 0.42, 92, '#BFE8A9');
  a.dot(width * 0.34, HORIZON + 46, width * 0.4, 82, '#AEE09A');
  // A fence of Ones.
  for (let at = -Math.ceil(width / 60) * 30; at < width / 2 + 30; at += 30) a.pill(at - 9, HORIZON - 34, 18, 52, 'snow', { gloss: false, shade: 0.12 });
  a.raw(`<rect x="${x}" y="${HORIZON - 14}" width="${width}" height="9" rx="4" fill="#DCE5FA"/>`);
  a.raw(`<rect x="${x}" y="${HORIZON}" width="${width}" height="${bottom - HORIZON}" fill="${a.linear([[0, '#8CCF74'], [0.5, '#A8DF86'], [1, '#BCEB98']])}"/>`);
  a.dot(0, 14, Math.min(width / 2 - 16, 250), 44, '#CDF2AE', 0.8);
  for (const [share, at] of [[-0.44, 34], [0.45, 26], [-0.36, -34], [0.38, -38], [0.3, 48]]) {
    const [fx, color] = [share * width, at % 4 === 0 ? RAMPS.yellow.base : '#FF8FBC'];
    for (let i = 0; i < 5; i++) a.dot(fx + Math.cos(i * 1.257) * 5, at + Math.sin(i * 1.257) * 4.4, 3.6, 3.4, '#FFFFFF');
    a.dot(fx, at, 3.2, 3, color);
  }
}

const ready = new Map<string, string>();
/** Draws exactly the part of the world that can be seen. Nothing hangs on the wall inside `free`. */
export function roomSvg(view: Rect, free: Rect, isGarden: boolean, tint: number): string {
  const key = [view.x, view.y, view.width, view.height, free.x, free.y, isGarden, tint].join();
  let svg = ready.get(key);
  if (!svg) {
    svg = draw(
      `where-room-${isGarden ? 'garden' : tint}-${Math.round(view.width)}`,
      (a) => a.group(`translate(${-view.x} ${-view.y})`, () => (isGarden ? outside(a, view) : inside(a, view, free, TINTS[tint % TINTS.length]))),
      Math.round(view.width),
      Math.round(view.height),
    );
    // A window that is being resized would fill the memory.
    if (ready.size > 24) ready.clear();
    ready.set(key, svg);
  }
  return svg;
}
