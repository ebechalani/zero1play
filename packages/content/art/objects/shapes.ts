/**
 * Geometric shapes as glossy vinyl toys. Children learn the shapes from these outlines, so they are
 * exact: straight sides, true angles, corners rounded by real arcs, and a rim that is equally wide
 * all around. The helpers at the top are shared with the signs and the cards.
 */
import { object, type Drawing } from '../define.ts';
import { follow, type Joint } from './animals-wild.ts';
import { rad, round, type Point } from './fruits.ts';
import { mass } from './nature.ts';
import { ellipse, mix, RAMPS, type Ramp } from '../../../art/src/kit.ts';

const unit = ([x0, y0]: Point, [x1, y1]: Point): Point => {
  const length = Math.hypot(x1 - x0, y1 - y0);
  return [(x1 - x0) / length, (y1 - y0) / length];
};

/** Moves every side of a polygon inwards by `depth`. The corners run clockwise. */
export function inset(corners: Point[], depth: number): Point[] {
  return corners.map((corner, i) => {
    const [ax, ay] = unit(corners.at(i - 1)!, corner);
    const [bx, by] = unit(corner, corners[(i + 1) % corners.length]);
    const reach = depth / (1 + ax * bx + ay * by);
    return [corner[0] - (ay + by) * reach, corner[1] + (ax + bx) * reach];
  });
}

/** A polygon whose corners are rounded by true arcs. `valley` is the radius where the outline turns inwards. */
export function rounded(corners: Point[], radius: number, valley = radius): string {
  const bends = corners.map((corner, i) => {
    const [ax, ay] = unit(corners.at(i - 1)!, corner);
    const [bx, by] = unit(corner, corners[(i + 1) % corners.length]);
    const turn = Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
    const r = turn > 0 ? radius : valley;
    const cut = r * Math.tan(Math.abs(turn) / 2);
    const pull = cut - (4 / 3) * Math.tan(Math.abs(turn) / 4) * r;
    const p = (x: number, y: number, reach: number) => `${round(corner[0] + x * reach)} ${round(corner[1] + y * reach)}`;
    return `${p(ax, ay, -cut)}C${p(ax, ay, -pull)} ${p(bx, by, pull)} ${p(bx, by, cut)}`;
  });
  return `M${bends.join('L')}Z`;
}

/** The corners of a regular polygon. The first one lies in the direction `turn`, where -90 is up. */
export const regular = (cx: number, cy: number, r: number, sides: number, turn = -90): Point[] =>
  Array.from({ length: sides }, (_, i) => [cx + r * Math.cos(rad(turn + (i * 360) / sides)), cy + r * Math.sin(rad(turn + (i * 360) / sides))]);

/** Two equal circles, joined at the bottom by straight sides that touch them. `depth` moves the outline inwards. */
export function heart(cx: number, top: number, bottom: number, reach: number, lobe: number, tip: number, notch: number) {
  const aside = reach - lobe;
  const cy = top + lobe;
  const low = bottom - tip;
  // The side touches both circles, so it stands square on this direction.
  const lean = Math.atan2(cy - low, aside) + Math.acos((tip - lobe) / Math.hypot(aside, cy - low));
  return (depth: number): string => {
    const [r, end, dent] = [lobe - depth, Math.max(4, tip - depth), notch + depth];
    const start = Math.atan2(-Math.sqrt((r + dent) ** 2 - aside ** 2), -aside);
    const p = (side: number, x: number, y: number) => `${round(cx + side * x)} ${round(y)}`;
    const on = (side: number, turn: number) => p(side, aside + r * Math.cos(turn), cy + r * Math.sin(turn));
    const foot = (side: number) => p(side, end * Math.cos(lean), low + end * Math.sin(lean));
    return `M${on(-1, start)}A${dent} ${dent} 0 0 0 ${on(1, start)}A${r} ${r} 0 0 1 ${on(1, lean)}L${foot(1)}A${end} ${end} 0 0 1 ${foot(-1)}L${on(-1, lean)}A${r} ${r} 0 0 1 ${on(-1, start)}Z`;
  };
}

/** A place on an outline, and where the outline is heading there. */
type Touch = { x: number; y: number; dx: number; dy: number };

function bow(from: Touch, to: Touch): string {
  const [x, y] = [to.x - from.x, to.y - from.y];
  const chord = Math.hypot(x, y) || 1;
  const pull = ({ dx, dy }: Touch) => (chord * 2) / (3 * (1 + Math.max(0, (dx * x + dy * y) / chord)));
  const [out, into] = [pull(from), pull(to)];
  return `C${round(from.x + from.dx * out)} ${round(from.y + from.dy * out)} ${round(to.x - to.dx * into)} ${round(to.y - to.dy * into)} ${round(to.x)} ${round(to.y)}`;
}

/**
 * A stroke that gets thick and thin, for brows, locks, grips and toothpaste. Its sides touch the round ends,
 * where the caps of a `limb` stand out as knobs as soon as the stroke gets thinner quickly.
 */
export function taper(spine: Joint[]): string {
  const last = spine.length - 1;
  const side = (t: number, sign: number): Touch => {
    const { x, y, dx, dy, half } = follow(spine, t);
    const [a, b] = [follow(spine, Math.max(0, t - 0.01)), follow(spine, Math.min(last, t + 0.01))];
    // Where the stroke gets thinner, its outline leans inwards and touches the pen further ahead.
    const lean = Math.max(-0.9, Math.min(0.9, (b.half - a.half) / Math.hypot(b.x - a.x, b.y - a.y)));
    const square = Math.sqrt(1 - lean * lean) * sign;
    const [nx, ny] = [square * dy - lean * dx, -square * dx - lean * dy];
    return { x: x + nx * half, y: y + ny * half, dx: -ny, dy: nx };
  };
  const tip = (t: number, sign: number): Touch => {
    const { x, y, dx, dy, half } = follow(spine, t);
    return { x: x + dx * half * sign, y: y + dy * half * sign, dx: -dy * sign, dy: dx * sign };
  };
  const stops = Array.from({ length: last * 2 + 1 }, (_, i) => i / 2);
  const edge = [...stops.map((t) => side(t, 1)), tip(last, 1), ...[...stops].reverse().map((t) => side(t, -1)), tip(0, -1)];
  return `M${round(edge[0].x)} ${round(edge[0].y)}${edge.map((from, i) => bow(from, edge[(i + 1) % edge.length])).join('')}Z`;
}

const RIM = 34;

/** Light along a piece of an ellipse: a long streak, a gap and a glint. The angles run from the glint up to the end of the streak. */
function sweep(cx: number, cy: number, rx: number, ry: number, from: number, to: number, gap: number): string {
  const at = (turn: number) => `${round(cx + rx * Math.cos(rad(turn)))} ${round(cy + ry * Math.sin(rad(turn)))}`;
  return `M${at(from - gap)}L${at(from - gap - 0.4)}M${at(from)}A${rx} ${ry} 0 0 1 ${at(to)}`;
}

/** Light along the side that leads to corner `i`, then around `share` of that corner, then `after` along the next side. */
function glance(corners: Point[], i: number, radius: number, before: number, share: number, after = 0): string {
  const corner = corners[i];
  const [ax, ay] = unit(corners.at(i - 1)!, corner);
  const [bx, by] = unit(corner, corners[(i + 1) % corners.length]);
  const turn = Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
  const cut = radius * Math.tan(turn / 2);
  const along = (reach: number) => `${round(corner[0] - ax * reach)} ${round(corner[1] - ay * reach)}`;
  // The middle of the arc lies beside the point where it begins.
  const [mx, my] = [corner[0] - ax * cut - ay * radius, corner[1] - ay * cut + ax * radius];
  const angle = Math.atan2(-ax, ay) + turn * share;
  const end = `A${radius} ${radius} 0 0 1 ${round(mx + radius * Math.cos(angle))} ${round(my + radius * Math.sin(angle))}`;
  return `M${along(before + 26)}L${along(before + 25)}M${along(before)}L${along(cut)}${end}${after ? `L${round(corner[0] + bx * after)} ${round(corner[1] + by * after)}` : ''}`;
}

/** `at` gives the outline, moved inwards by some pixels. `light` runs along the middle of the rim. */
function toy(id: string, paint: Ramp, at: (depth: number) => string, light: string): Drawing {
  return object(id, (a) => {
    mass(a, at(0), paint, 17, () => {
      // The rim is plain, so that it stays equally clean all around.
      a.group('translate(-17 -19.6)', () => a.flat(at(0), paint.base));
      // It falls away on every side: bright towards the sun, plain on the other side.
      a.flat(at(0), a.linear([[0, mix(paint.light, '#FFFFFF', 0.1), 0.75], [0.44, paint.light, 0]], 48));
      a.flat(at(RIM - 5), a.linear([[0, paint.deep, 0.75], [0.46, paint.deep, 0], [0.62, paint.light, 0], [1, mix(paint.light, '#FFFFFF', 0.4), 0.75]], 48));
      mass(a, at(RIM), { light: paint.light, base: mix(paint.base, paint.light, 0.14), deep: paint.base, shade: paint.deep }, 7);
    });
    a.line(light, '#FFFFFF', 12, 0.85);
  });
}

/** A toy with straight sides. The other values say where the light runs, see `glance`. */
function cut(id: string, paint: Ramp, corners: Point[], radius: number, before: number, share: number, after = 0, valley = radius): Drawing {
  const outline = (depth: number) => rounded(inset(corners, depth), Math.max(7, radius - depth), valley + depth);
  return toy(id, paint, outline, glance(inset(corners, RIM / 2), 0, radius - RIM / 2, before, share, after));
}

const box = (w: number, h: number): Point[] => [[256 - w / 2, 256 - h / 2], [256 + w / 2, 256 - h / 2], [256 + w / 2, 256 + h / 2], [256 - w / 2, 256 + h / 2]];

const star = (cy: number, outer: number, inner: number): Point[] => {
  const dents = regular(256, cy, inner, 5, -54);
  return regular(256, cy, outer, 5).flatMap((tip, i) => [tip, dents[i]]);
};

const SKY: Ramp = { light: '#A6E1FF', base: '#2FA9F7', deep: '#1B7BDB', shade: '#1D55AE' };
const ROSE: Ramp = { light: '#FFBEDC', base: '#FF74B1', deep: '#DF4590', shade: '#A93A7C' };

export default [
  toy('shape-circle', RAMPS.blue, (d) => ellipse(256, 256, 218 - d, 218 - d), sweep(256, 256, 201, 201, 204, 250, 9)),
  cut('shape-square', RAMPS.orange, box(404, 404), 46, 150, 1, 120),
  cut('shape-triangle', RAMPS.leaf, [[256, 8], [515.7, 457.8], [-3.7, 457.8]], 46, 200, 0.3),
  cut('shape-rectangle', RAMPS.purple, box(456, 284), 46, 100, 1, 150),
  cut('shape-star', RAMPS.yellow, star(279, 278, 150), 38, 126, 0.3, 0, 26),
  toy('shape-heart', RAMPS.red, heart(256, 52, 462, 226, 124, 44, 10), sweep(154, 176, 107, 107, 196, 262, 17)),
  cut('shape-diamond', SKY, [[256, 4], [432, 256], [256, 508], [80, 256]], 36, 180, 0.3),
  cut('shape-hexagon', RAMPS.turquoise, regular(256, 256, 234, 6, -120), 42, 140, 1, 100),
  toy('shape-oval', ROSE, (d) => ellipse(256, 256, 228 - d, 158 - d), sweep(256, 256, 211, 141, 206, 248, 8)),
];
