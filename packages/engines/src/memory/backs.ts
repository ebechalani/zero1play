// What the backs of the cards look like. Every pattern is made of Zeros and Ones, in white
// that lets the colour of the card shine through, so it goes with every theme.
import type { Theme } from '@zero1/core';
import { svgUrl } from '@zero1/art';
import type { Paint, StageEnv } from '@zero1/engine-sdk';

type Pattern = Theme['pattern'];

/** One tile of wallpaper is 48 wide and 48 high, and its right edge continues on the left. */
const SIZE = 48;
const zero = (x: number, y: number, r: number, line = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke-width="${line}"/>`;
const dot = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="none"/>`;
/** A One from the middle of its first end to the middle of its last one. */
const one = (x1: number, y1: number, x2: number, y2: number, line = 3.6) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke-width="${line}"/>`;
/** The corners of a shape, some of them nearer to the middle than the others. */
const corners = (x: number, y: number, count: number, radii: number[]) =>
  Array.from({ length: count }, (_, i) => {
    const angle = ((i * 360) / count - 90) * (Math.PI / 180);
    return `${(x + Math.cos(angle) * radii[i % radii.length]).toFixed(2)} ${(y + Math.sin(angle) * radii[i % radii.length]).toFixed(2)}`;
  }).join('L');
const star = (x: number, y: number) => `<path d="M${corners(x, y, 10, [6.6, 3.2])}Z" fill="#fff" stroke-width="2.6" stroke-linejoin="round"/>`;
/** Three Ones that cross each other. */
const flake = (x: number, y: number) => one(x, y - 8, x, y + 8, 2.8) + one(x - 6.9, y - 4, x + 6.9, y + 4, 2.8) + one(x - 6.9, y + 4, x + 6.9, y - 4, 2.8);
/** A nut with its hole. */
const nut = (x: number, y: number) => `<path d="M${corners(x, y, 6, [6])}Z" stroke-width="4.4" stroke-linejoin="round"/>`;
const twice = (motif: (x: number, y: number) => string, between: (x: number, y: number) => string) => motif(12, 12) + motif(36, 36) + between(36, 12) + between(12, 36);
const leaf = (x: number, y: number) =>
  `${one(x, y + 7, x, y, 2.6)}<ellipse cx="${x - 4.4}" cy="${y - 3.4}" rx="5" ry="2.9" transform="rotate(38 ${x - 4.4} ${y - 3.4})" fill="#fff" stroke="none"/><ellipse cx="${x + 4.4}" cy="${y - 3.4}" rx="5" ry="2.9" transform="rotate(-38 ${x + 4.4} ${y - 3.4})" fill="#fff" stroke="none"/>`;

const PATTERNS: Record<Pattern, () => string> = {
  rings: () => twice((x, y) => zero(x, y, 6), (x, y) => one(x, y - 5.4, x, y + 5.4, 4.2)),
  dots: () => twice((x, y) => dot(x, y, 5.6), (x, y) => dot(x, y, 2.4)),
  waves: () => [6, 30].map((y) => `<path d="M-12 ${y}q6 -9 12 0t12 0t12 0t12 0t12 0t12 0" stroke-width="3.4"/>${dot(6, y + 12, 2)}${dot(30, y + 12, 2)}`).join(''),
  stars: () => twice(star, (x, y) => dot(x, y, 2.2)),
  leaves: () => twice(leaf, (x, y) => dot(x, y, 2.2)),
  bolts: () => twice(nut, (x, y) => one(x - 3, y + 3, x + 3, y - 3, 3.4)),
  bricks: () => one(6, 12, 18, 12, 8) + one(30, 12, 42, 12, 8) + one(-6, 36, 6, 36, 8) + one(18, 36, 30, 36, 8) + one(42, 36, 54, 36, 8),
  snow: () => twice(flake, (x, y) => dot(x, y, 2.4)),
};

const wallpaper = (pattern: Pattern) =>
  svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}"><g fill="none" stroke="#fff" stroke-linecap="round" opacity=".3">${PATTERNS[pattern]()}</g></svg>`);

/** Without a theme every round takes another colour out of the toy box. */
type Toy = Exclude<Paint, `#${string}`>;
const TOYS: readonly Toy[] = ['blue', 'purple', 'coral', 'turquoise', 'orange', 'leaf', 'pink'];

export interface Back {
  paint: Paint;
  /** Colour of the edge, which can be seen while the card stands upright. */
  edge: string;
  /** For `background-image`. */
  wallpaper: string;
}

export function backFor(theme: StageEnv['theme'], roundIndex: number, toys = TOYS): Back {
  const color = theme?.palette.primary;
  const toy = toys[roundIndex % toys.length];
  const look = color?.startsWith('#') ? { paint: color as Paint, edge: `color-mix(in oklab, ${color} 74%, black)` } : { paint: toy, edge: `var(--color-${toy}-deep)` };
  return { ...look, wallpaper: `url("${wallpaper(theme?.pattern ?? 'rings')}")` };
}
