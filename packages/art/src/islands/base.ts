/**
 * The ground of every island: shallow water, a ring of foam, a thick shaded body
 * and a soft lip of grass, sand, snow or paint that hangs over its edge.
 */
import { blob, ellipse, mix, type Art, type Paint } from '../kit.ts';
import { openCurve, rampFor, TILT, type Pt } from './diorama.ts';

export interface BaseStyle {
  /** The ground you walk on. */
  top: Paint;
  /** The body, from the lip down to the water. */
  side: Paint;
  /** What hangs over the edge. Default: the paint of the ground. */
  lip?: Paint;
  /** How far the lip hangs down, shortest and longest scallop in px. */
  drip?: [number, number];
  scallops?: number;
  cx?: number;
  cy?: number;
  rx?: number;
  /** Height of the body in px. */
  h?: number;
  /** Changes the outline a little, so no two islands have the same shape. */
  seed?: number;
  wobble?: number;
  /** Layers of earth in the body. Default true. */
  strata?: boolean;
  /** Colour of the shallow water around the island. */
  shallow?: string;
  /** Drawn on the body and clipped to it. */
  onSide?: (a: Art, ground: Ground) => void;
  /** Drawn on the ground and clipped to it: paths, lawns, floors. */
  onTop?: (a: Art, ground: Ground) => void;
  /** Soft shadows of what stands on the ground. They end at the shore: a shadow cannot lie on the air behind it. */
  shadows?: [x: number, y: number, r: number, opacity?: number][];
  shadowColor?: string;
}

export interface Ground {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  h: number;
  /** The outline of the ground you walk on. Clip to it what runs over the edge. */
  surface: string;
  /** A point near the edge. 0 is right, 90 is the front, 180 is left. `grow` 1 is the edge, `down` moves it towards the water. */
  rim(degrees: number, grow?: number, down?: number): Pt;
}

/** Small repeatable random numbers, so a drawing is always the same. */
export function dice(seed: number): () => number {
  let state = Math.floor(seed * 7919) + 17;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

/** Shallow water, a soft ripple and a ring of foam around whatever stands in the sea. `at` gives its waterline. */
export function foam(a: Art, cx: number, cy: number, rx: number, at: (degrees: number, grow: number) => Pt, seed = 1, shallow = '#C9FFF6'): void {
  /* The glow has to end before the canvas does, or the sea shows a straight cut. */
  const deep = Math.min(rx * TILT * 1.42, a.height - 1 - (cy + 4));
  a.dot(cx, cy + 4, rx * 1.2, deep, a.radial([[0, shallow, 0.9], [0.72, shallow, 0.6], [0.86, shallow, 0.26], [1, shallow, 0]]));
  const lower = ([x, y]: Pt): Pt => [x, y + 5];
  a.line(blob(Array.from({ length: 40 }, (_, i) => lower(at(i * 9, 1.12 + 0.012 * Math.sin(i * 0.9 + seed)))), 1), '#FFFFFF', 3.2, 0.42);
  a.flat(blob(Array.from({ length: 34 }, (_, i) => lower(at((i * 360) / 34, i % 2 ? 1.03 : 1.075 + 0.012 * Math.sin(i * 2.3 + seed)))), 1.25), '#FFFFFF', 0.95);
}

export function islandBase(a: Art, style: BaseStyle): Ground {
  const { cx = 320, cy = 398, rx = 262, h = 68, seed = 1, wobble = 0.03, drip = [15, 32], scallops = 12, shallow = '#C9FFF6' } = style;
  const ry = rx * TILT;
  const [top, side, lip] = [rampFor(style.top), rampFor(style.side), rampFor(style.lip ?? style.top)];
  const radius = (t: number) => 1 + wobble * (0.7 * Math.cos(2 * t + seed) + 0.6 * Math.cos(3 * t + seed * 2.1) + 0.3 * Math.cos(5 * t + seed * 0.7));
  const rim = (degrees: number, grow = 1, down = 0): Pt => {
    const t = (degrees * Math.PI) / 180;
    return [cx + rx * radius(t) * grow * Math.cos(t), cy + ry * radius(t) * grow * Math.sin(t) + down];
  };
  const surface = blob(Array.from({ length: 36 }, (_, i) => rim(i * 10)), 1);
  const ground: Ground = { cx, cy, rx, ry, h, surface, rim };
  const front = (grow: number, down: number | ((degrees: number) => number), step = 9): Pt[] =>
    Array.from({ length: Math.round(180 / step) + 1 }, (_, i) => 180 - i * step).map((t) => rim(t, grow, typeof down === 'number' ? down : down(t)));

  const foot = 0.945;
  foam(a, cx, cy + h, rx, (degrees, grow) => rim(degrees, foot * grow, h), seed, shallow);

  /* The body bulges a little, like a cushion. */
  const levels: [number, number][] = [[0, 0.985], [0.3, 1.004], [0.62, 0.998], [0.86, 0.976], [1, foot]];
  const wall = [...levels.map(([down, grow]) => rim(180, grow, h * down)), ...front(foot, h).slice(1, -1), ...[...levels].reverse().map(([down, grow]) => rim(0, grow, h * down))];
  const body = `${openCurve(wall)}Z`;
  const edge = scallopEdge(rim, drip, scallops, seed);
  const lipPath = `${openCurve(edge)}L${rim(0).join(' ')}L${rim(180).join(' ')}Z`;
  a.flat(body, a.linear([[0, mix(side.base, side.light, 0.55)], [0.22, side.base], [0.6, mix(side.base, side.deep, 0.62)], [0.88, side.deep], [1, mix(side.deep, side.shade, 0.45)]], 0));
  a.clip(body, () => {
    if (style.strata !== false) {
      a.line(openCurve(front(0.99, (t) => h * 0.6 + Math.sin(t * 0.09 + seed) * 2.4)), side.light, h * 0.13, 0.3);
      a.line(openCurve(front(0.985, (t) => h * 0.8 + Math.sin(t * 0.07 + seed * 2) * 2)), side.shade, h * 0.07, 0.22);
    }
    style.onSide?.(a, ground);
    a.line(openCurve(front(foot, h)), side.shade, 11, 0.3);
    a.group('translate(2 9)', () => a.flat(lipPath, side.shade, 0.34));
  });

  /* The lip and the ground. */
  a.flat(lipPath, a.linear([[0, mix(lip.base, lip.deep, 0.35)], [0.5, mix(lip.base, lip.deep, 0.75)], [1, mix(lip.deep, lip.shade, 0.35)]], 0));
  a.clip(lipPath, () => a.group('translate(-2 -6)', () => a.flat(lipPath, a.linear([[0, mix(lip.base, lip.light, 0.35)], [0.4, lip.base], [1, mix(lip.base, lip.deep, 0.6)]], 0))));
  for (const [at, size] of [[158, 1], [139, 0.8], [118, 0.6]] as const) {
    const [x, y] = rim(at, 1, drip[0] * 0.62);
    a.shine(x, y, 11 * size, 3.2 * size, 40 - (158 - at) * 0.62, 0.5);
  }
  a.flat(surface, a.linear([[0, mix(top.base, top.light, 0.62)], [0.5, mix(top.base, top.light, 0.22)], [1, mix(top.base, top.deep, 0.22)]], 62));
  a.clip(surface, () => {
    style.onTop?.(a, ground);
    for (const [x, y, r, opacity] of style.shadows ?? []) cast(a, x, y, r, opacity, style.shadowColor);
    a.line(openCurve(front(0.991, 0)), mix(lip.light, '#FFFFFF', 0.3), 4.5, 0.75);
  });
  return ground;
}

/** The hanging edge of the lip: round scallops of different length. */
function scallopEdge(rim: Ground['rim'], [short, long]: [number, number], count: number, seed: number): Pt[] {
  const random = dice(seed + 3);
  const widths = Array.from({ length: count }, () => 0.75 + random() * 0.5);
  const total = widths.reduce((sum, w) => sum + w, 0);
  const points: Pt[] = [rim(180), rim(179.5, 1, short * 0.8)];
  let t = 180;
  widths.forEach((w, i) => {
    const span = (w / total) * 180;
    const depth = short + (long - short) * (0.35 + 0.65 * random());
    if (i > 0) points.push(rim(t, 1, short));
    points.push(rim(t - span * 0.24, 1, short + (depth - short) * 0.86), rim(t - span * 0.5, 1, depth), rim(t - span * 0.76, 1, short + (depth - short) * 0.86));
    t -= span;
  });
  points.push(rim(0.5, 1, short * 0.8), rim(0));
  return points;
}

/** A stone at the shore with its own bit of foam. (x, y) is where it meets the water. */
export function shoreRock(a: Art, x: number, y: number, s: number, paint: Paint = 'metal'): void {
  a.dot(x, y + 1 * s, 40 * s, 13 * s, '#FFFFFF', 0.92);
  a.solid(blob([[x - 31 * s, y], [x - 30 * s, y - 17 * s], [x - 11 * s, y - 31 * s], [x + 12 * s, y - 28 * s], [x + 29 * s, y - 14 * s], [x + 31 * s, y], [x, y + 8 * s]], 0.8), paint, { shade: 0.14 });
  a.shine(x - 11 * s, y - 21 * s, 7 * s, 2.8 * s, -26, 0.5);
}

/** A soft shadow on the ground, stretched away from the sun. */
export function cast(a: Art, cx: number, cy: number, r: number, opacity = 0.26, color = '#1E2A5A'): void {
  a.flat(ellipse(cx + r * 0.1, cy + r * 0.03, r, r * TILT), a.radial([[0, color, opacity], [0.62, color, opacity * 0.72], [1, color, 0]]));
}
