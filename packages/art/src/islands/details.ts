/** Small things that several islands share: windows, doors, flags, letters and digits. */
import { ellipse, mix, type Art, type Paint } from '../kit.ts';
import { rampFor, stroke } from './diorama.ts';

/** What the parts of an island need to know. The box is in island units (640 by 600). */
export type Motion = 'float' | 'spin' | 'sway' | 'puff' | 'blink';
export interface MovingPart {
  box: [x: number, y: number, w: number, h: number];
  motion: Motion;
  /** The point that stays still, in island units. Default: the middle of the box. */
  pivot?: [x: number, y: number];
  /** Drawn in island units, like the island itself. */
  draw(a: Art): void;
}
export interface IslandDrawing {
  draw(a: Art): void;
  parts: MovingPart[];
}

const f = (v: number) => String(Math.round(v * 10) / 10);

/** A door or window shape that stands on (cx, y): straight sides, round top. */
export function arch(cx: number, y: number, w: number, h: number): string {
  const r = w / 2;
  return `M${f(cx - r)} ${f(y)}V${f(y - h + r)}A${f(r)} ${f(r)} 0 0 1 ${f(cx + r)} ${f(y - h + r)}V${f(y)}Z`;
}

const GLOW: [number, string][] = [[0, '#FFF6C4'], [0.55, '#FFDD72'], [1, '#FFB648']];
const GLASS: [number, string][] = [[0, '#EAFBFF'], [0.5, '#A9E3FF'], [1, '#5DB6F2']];

export interface WindowOptions {
  frame?: Paint;
  /** Warm light inside, or clear sky glass. */
  light?: boolean;
  bars?: boolean;
  /** Width of the frame. */
  rim?: number;
}

/** An arched window that stands on (cx, y). */
export function archWindow(a: Art, cx: number, y: number, w: number, h: number, o: WindowOptions = {}): void {
  const { frame = 'cream', light = true, bars = true, rim = Math.max(3, w * 0.13) } = o;
  a.solid(arch(cx, y + rim, w + rim * 2, h + rim * 2), frame, { shade: 0.08 });
  const glass = arch(cx, y, w, h);
  a.flat(glass, a.linear(light ? GLOW : GLASS));
  a.clip(glass, () => {
    a.line(`M${f(cx - w / 2)} ${f(y)}V${f(y - h + w / 2)}A${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(cx + w / 2)} ${f(y - h + w / 2)}`, light ? '#C9620F' : '#1B46B8', rim * 0.9, 0.28);
    if (bars) a.line(`M${f(cx)} ${f(y)}V${f(y - h)}M${f(cx - w / 2)} ${f(y - h * 0.46)}H${f(cx + w / 2)}`, rampFor(frame).base, Math.max(2, rim * 0.7));
    if (!light) a.flat(`M${f(cx - w * 0.36)} ${f(y - h * 0.3)}L${f(cx + w * 0.1)} ${f(y - h * 0.86)}H${f(cx + w * 0.28)}L${f(cx - w * 0.36)} ${f(y - h * 0.08)}Z`, '#FFFFFF', 0.4);
  });
}

/** The Zero as a window: a ring with glass. */
export function zeroWindow(a: Art, cx: number, cy: number, r: number, o: WindowOptions & { ry?: number } = {}): void {
  const { frame = 'cream', light = true, bars = false, rim = Math.max(3, r * 0.26), ry = r } = o;
  a.solid(ellipse(cx, cy, r + rim, ry + rim), frame, { shade: 0.08 });
  a.dot(cx, cy, r, ry, a.linear(light ? GLOW : GLASS));
  a.clip(ellipse(cx, cy, r, ry), () => {
    a.line(ellipse(cx + rim * 0.2, cy + rim * 0.3, r, ry), light ? '#C9620F' : '#1B46B8', rim * 0.8, 0.28);
    if (bars) a.line(`M${f(cx)} ${f(cy - ry)}V${f(cy + ry)}M${f(cx - r)} ${f(cy)}H${f(cx + r)}`, rampFor(frame).base, Math.max(2, rim * 0.7));
  });
  a.shine(cx - r * 0.34, cy - ry * 0.4, r * 0.3, ry * 0.16, -35, light ? 0.8 : 0.75);
}

/** A round-topped wooden door that stands on (cx, y). */
export function archDoor(a: Art, cx: number, y: number, w: number, h: number, paint: Paint, o: { frame?: Paint; peek?: boolean } = {}): void {
  const rim = Math.max(4, w * 0.12);
  a.solid(arch(cx, y, w + rim * 2, h + rim), o.frame ?? 'cream', { shade: 0.07 });
  a.solid(arch(cx, y, w, h), paint, {
    shade: 0.08,
    inside: () => a.line(`M${f(cx - w / 6)} ${f(y)}V${f(y - h)}M${f(cx + w / 6)} ${f(y)}V${f(y - h)}`, rampFor(paint).deep, Math.max(1.6, w * 0.035), 0.45),
  });
  if (o.peek !== false) zeroWindow(a, cx, y - h * 0.68, w * 0.17, { frame: o.frame ?? 'cream' });
  a.ball(cx + w * 0.3, y - h * 0.38, w * 0.07, w * 0.07, 'yellow', { gloss: w > 30 });
}

/** An open gate with warm light behind it. Stands on (cx, y). */
export function openGate(a: Art, cx: number, y: number, w: number, h: number, frame: Paint): void {
  const rim = Math.max(5, w * 0.14);
  a.solid(arch(cx, y, w + rim * 2, h + rim), frame, { shade: 0.06 });
  const hole = arch(cx, y, w, h);
  a.flat(hole, a.linear([[0, '#B5480F'], [0.35, '#F08C1A'], [0.75, '#FFD25E'], [1, '#FFF3B0']]));
  a.clip(hole, () => a.line(`M${f(cx - w / 2)} ${f(y)}V${f(y - h + w / 2)}A${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(cx + w / 2)} ${f(y - h + w / 2)}`, '#7A2A0C', rim, 0.35));
}

/** A little pole with a gold ball, for a flag that is a moving part. */
export function flagPole(a: Art, x: number, y: number, h: number, paint: Paint = 'cream'): void {
  a.pill(x - 2.4, y - h, 4.8, h, paint, { gloss: false });
  a.ball(x, y - h, 4.6, 4.6, 'yellow', { gloss: false });
}

/** A waving pennant whose pole side is at (x, y). It flies to the right. */
export function pennant(a: Art, x: number, y: number, w: number, h: number, paint: Paint): void {
  const r = rampFor(paint);
  const d = `M${f(x)} ${f(y)}C${f(x + w * 0.22)} ${f(y - h * 0.2)} ${f(x + w * 0.42)} ${f(y + h * 0.3)} ${f(x + w * 0.66)} ${f(y + h * 0.18)}S${f(x + w * 0.9)} ${f(y + h * 0.3)} ${f(x + w)} ${f(y + h * 0.42)}C${f(x + w * 0.8)} ${f(y + h * 0.58)} ${f(x + w * 0.7)} ${f(y + h * 0.66)} ${f(x + w * 0.52)} ${f(y + h * 0.78)}S${f(x + w * 0.2)} ${f(y + h * 0.84)} ${f(x)} ${f(y + h)}Z`;
  a.solid(d, paint, {
    shade: 0.06,
    inside: () => {
      a.flat(`M${f(x + w * 0.24)} ${f(y - h * 0.3)}C${f(x + w * 0.36)} ${f(y + h * 0.2)} ${f(x + w * 0.3)} ${f(y + h * 0.7)} ${f(x + w * 0.24)} ${f(y + h * 1.1)}H${f(x + w * 0.44)}C${f(x + w * 0.52)} ${f(y + h * 0.7)} ${f(x + w * 0.5)} ${f(y + h * 0.3)} ${f(x + w * 0.4)} ${f(y - h * 0.3)}Z`, r.deep, 0.42);
    },
  });
}

/** A shrub is a cluster of Zeros. It stands on (x, y) and is about 90 wide at scale 1. */
export function shrub(a: Art, x: number, y: number, s: number, paint: Paint, berries?: Paint): void {
  a.shadow(x + 5 * s, y, 58 * s, 13 * s, 0.24);
  a.group(`translate(${f(x)} ${f(y)}) scale(${s})`, () => {
    a.ball(27, -21, 25, 23, paint, { gloss: false, shade: 0.1 });
    a.ball(-26, -19, 23, 21, paint, { gloss: false, shade: 0.1 });
    a.ball(-1, -30, 30, 31, paint, { gloss: false, shade: 0.09 });
    a.shine(-13, -45, 8, 4, -34, 0.5);
    if (berries) for (const [bx, by] of [[-30, -22], [-10, -28], [12, -40], [14, -16], [34, -24]] as const) a.ball(bx, by, 5, 5, berries, { gloss: false });
  });
}

/* ---------- letters and digits as solid shapes ---------- */

/** Centre lines in a box about 100 wide and 140 high, standing on y = 0. A line that turns back on itself is split in two. */
const GLYPHS = {
  '0': ['M50 -126C92 -126 92 -14 50 -14C8 -14 8 -126 50 -126Z'],
  '1': ['M24 -100L56 -122L56 -16', 'M24 -16L88 -16'],
  '2': ['M20 -92C20 -134 88 -134 84 -86C82 -60 40 -42 22 -16L86 -16'],
  '3': ['M22 -110C40 -132 82 -126 78 -94C76 -76 58 -70 44 -70C62 -70 86 -64 84 -38C82 -6 34 -8 18 -28'],
  B: ['M20 -14L20 -124L48 -124C82 -124 82 -72 48 -72L20 -72', 'M48 -72C90 -72 90 -14 48 -14L20 -14'],
  C: ['M84 -104C62 -134 18 -124 16 -70C14 -16 62 -4 84 -34'],
  E: ['M80 -122L22 -122L22 -16L80 -16', 'M22 -70L68 -70'],
  S: ['M80 -108C62 -132 20 -126 22 -96C24 -66 82 -76 82 -42C82 -8 36 -6 16 -30'],
  /* Arabic ain and noon. The dot of noon is a separate shape: see NOON_DOT. */
  ain: ['M78 -114C54 -132 24 -120 26 -98C28 -82 48 -78 74 -84', 'M74 -84C36 -82 8 -62 12 -36C16 -8 58 -4 92 -20'],
  noon: ['M4 -74C-6 -28 16 -10 48 -10C84 -10 104 -36 92 -92'],
} satisfies Record<string, string[]>;
export type GlyphName = keyof typeof GLYPHS;

/** Middle of the dot over noon, in shares of the letter's height. */
export const NOON_DOT = { x: 46 / 138, y: -82 / 138, r: 13 / 138 };

/** The outline of a letter or digit as one solid shape. `h` is its height, `weight` the width of the strokes. */
export function glyph(name: GlyphName, x: number, y: number, h: number, weight = 0.24): string {
  const s = h / 138;
  const lines = GLYPHS[name].map((d) => d.replace(/([A-Z])|(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (_, command, px, py) => (command ? command : `${f(x + Number(px) * s)} ${f(y + Number(py) * s)} `)));
  return stroke(lines, h * weight, 4);
}

/** A star-shaped or round patch of light that makes a lamp glow. */
export function glow(a: Art, cx: number, cy: number, r: number, color = '#FFE08A', strength = 0.8): void {
  a.dot(cx, cy, r, r, a.radial([[0, mix(color, '#FFFFFF', 0.4), strength], [0.45, color, strength * 0.45], [1, color, 0]]));
}
