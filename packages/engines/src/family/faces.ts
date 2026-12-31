// Draws a face from its parts: head, hair, glasses, beard, headscarf. Everything is drawn around the same grown-up
// head, whose middle is (60, 58). Children get a rounder one with bigger eyes. Plain text, so a cover can use it, too.
import { Art, ellipse, INK, mix, RAMPS, roundRect, type Ramp } from '@zero1/art/kit.ts';
import { HAIR } from './hair.ts';
import type { Sex } from './kin.ts';
import type { Age, Look } from './looks.ts';

export interface Someone {
  sex: Sex;
  age: Age;
  look: Look;
}
export type Mood = 'smile' | 'laugh';

const SKINS: Ramp[] = [
  { light: '#FFF0E4', base: '#FFDAC0', deep: '#F0AE8C', shade: '#C97B62' },
  { light: '#FFE3CB', base: '#FFCBA3', deep: '#EC9D73', shade: '#BF6E52' },
  { light: '#FAD9B4', base: '#EDB98A', deep: '#CC8C5E', shade: '#965C40' },
  { light: '#EDBD91', base: '#D3955F', deep: '#AE6F43', shade: '#7F4933' },
  { light: '#CC9469', base: '#A96E45', deep: '#845031', shade: '#5C3526' },
  { light: '#B87E5B', base: '#8E5B43', deep: '#6B4131', shade: '#482A24' },
];
export const HAIRS: Ramp[] = [
  { light: '#67618A', base: '#35304F', deep: '#221D3A', shade: '#171329' },
  { light: '#99664E', base: '#653D2D', deep: '#472722', shade: '#311A1B' },
  { light: '#CF9161', base: '#9E5F38', deep: '#774029', shade: '#532B21' },
  { light: '#FFBC80', base: '#E67A35', deep: '#BC5126', shade: '#83341F' },
  { light: '#FFECAE', base: '#F5C85E', deep: '#D99A3C', shade: '#A66C2A' },
  { light: '#EEF1FB', base: '#BCC5DF', deep: '#919CC3', shade: '#6A76A3' },
  { light: '#FFFFFF', base: '#EEF1FA', deep: '#C2CBE6', shade: '#96A2CB' },
];
/** Clothes and headscarves. */
export const WEAR: Ramp[] = [RAMPS.turquoise, RAMPS.coral, RAMPS.purple, RAMPS.yellow, RAMPS.leaf, RAMPS.blue, RAMPS.pink, RAMPS.orange];
/** Behind the faces: the father's family, the mother's family, and home. */
const BACK = {
  m: { light: '#E4F8FF', base: '#A9E0F5', deep: '#76BEE0', shade: '#4A93BC' },
  f: { light: '#FFF0E6', base: '#FFD0BD', deep: '#F5A48F', shade: '#D07A6C' },
  h: { light: '#FFFBE8', base: '#FFEBAE', deep: '#F2CB72', shade: '#C99A44' },
} satisfies Record<Sex | 'h', Ramp>;
export type Back = keyof typeof BACK;

const RADIUS = 57;
/** The part of the disc that people do not leave. */
const DISC = ellipse(60, 60, RADIUS, RADIUS);

/** How the head of an age differs from that of a grown-up: wider, less high, lower. */
const HEADS: Record<Age, { scale: [number, number]; y: number; eye: number; eyesAt: number; gap: number }> = {
  baby: { scale: [1.14, 1.0], y: 8, eye: 4.9, eyesAt: 65, gap: 25 },
  child: { scale: [1.08, 0.98], y: 4, eye: 4.6, eyesAt: 62, gap: 23 },
  grown: { scale: [1, 1], y: 0, eye: 3.7, eyesAt: 57.5, gap: 21.5 },
  old: { scale: [1, 0.99], y: 1, eye: 3.4, eyesAt: 58, gap: 21.5 },
  great: { scale: [0.98, 0.95], y: 5, eye: 3.1, eyesAt: 58.5, gap: 21 },
};
const n = (value: number) => String(Math.round(value * 100) / 100);
const HEAD = 'M60 29C76.5 29 86 41 85.5 57C85 73.5 75 86 60 86C45 86 35 73.5 34.5 57C34 41 43.5 29 60 29Z';

const drawn = new Map<string, string>();

/** The markup of a face in a box of 120 by 120. `scope` keeps the ids of two drawings on one page apart. */
export function faceSvg(someone: Someone, { mood = 'smile', back = 'h', scope = 'f' }: { mood?: Mood; back?: Back; scope?: string } = {}): string {
  const { sex, age, look } = someone;
  const name = [scope, back, sex, age, ...Object.values(look)].join('-').replace(/[^\w-]/g, '') + (mood === 'laugh' ? 'L' : '');
  const before = drawn.get(name);
  if (before) return before;
  const a = new Art(name, 120, 120);
  a.flat(DISC, a.radial([[0, BACK[back].light], [0.55, BACK[back].light], [1, BACK[back].base]], 0.36, 0.28, 0.85));
  a.clip(DISC, () => a.group('translate(-4.2 -5) scale(1.07)', () => person(a, someone, mood)));
  const svg = a.inner();
  drawn.set(name, svg);
  return svg;
}

function person(a: Art, { sex, age, look }: Someone, mood: Mood) {
  const skin = SKINS[look.skin] ?? SKINS[1]!;
  const hair = HAIRS[look.hair] ?? HAIRS[1]!;
  const wear = WEAR[look.wear] ?? WEAR[0]!;
  const { scale: [wide, high], y } = HEADS[age];
  const cut = HAIR[look.style];
  const onHead = (draw: () => void) => a.group(`translate(${n(60 - 60 * wide)} ${n(y + 58 - 58 * high)}) scale(${n(wide)} ${n(high)})`, draw);
  const paint = look.style.startsWith('scarf') ? wear : hair;

  onHead(() => cut.back?.(a, paint));
  body(a, { sex, age, look }, skin, wear);
  onHead(() => {
    if (!cut.hidesEars) for (const side of [-1, 1]) a.ball(60 + side * 25.5, 59, 5, 6.5, skin, { gloss: false, shade: 0.12 });
    a.solid(HEAD, skin, { shade: 0.06 });
    // The hair throws a soft shadow on the forehead.
    if (cut.front && !cut.isBare) a.clip(HEAD, () => a.group('translate(1 3.5)', () => cut.front!(a, { light: skin.deep, base: skin.deep, deep: skin.deep, shade: skin.deep }), 0.45));
  });
  features(a, { sex, age, look }, skin, hair, mood);
  onHead(() => cut.front?.(a, paint));
  if (look.glasses) glasses(a, age, look);
}

/** Shoulders, a neck, and something nice to wear. */
function body(a: Art, { sex, age, look }: Someone, skin: Ramp, wear: Ramp) {
  const isSmall = age === 'child' || age === 'baby';
  const top = isSmall ? 95 : 91;
  const far = isSmall ? 33 : sex === 'm' ? 47 : 41;
  const shoulders = `M${60 - far} 124C${60 - far - 1} ${top + 10} ${60 - far + 12} ${top + 4} 48 ${top}Q60 ${top + 9} 72 ${top}C${60 + far - 12} ${top + 4} ${60 + far + 1} ${top + 10} ${60 + far} 124Z`;
  // Skin and shirt of the same colour would melt into each other.
  a.solid(shoulders, wear, { shade: 0.1 });
  a.pill(isSmall ? 52 : 51, 78, isSmall ? 16 : 18, isSmall ? 23 : 21, { ...skin, base: mix(skin.base, skin.deep, 0.55), light: skin.base }, { gloss: false, shade: 0 });
  if (look.style.startsWith('scarf')) return;
  if (isSmall) {
    for (const at of look.wear % 2 ? [104, 112] : []) a.line(`M22 ${at}Q60 ${at + 11} 98 ${at}`, wear.light, 3, 0.75);
    if (age === 'baby') a.solid(`M44 ${top}Q60 ${top + 26} 76 ${top}Q60 ${top + 9} 44 ${top}Z`, RAMPS.snow, { shade: 0.1 });
    return;
  }
  if (sex === 'm') {
    // A collar.
    for (const side of [-1, 1]) a.solid(`M60 ${top + 9}L${60 + side * 12.5} ${top - 2.5}Q${60 + side * 19} ${top + 4} ${60 + side * 11} ${top + 15}Z`, { ...wear, base: wear.light, deep: wear.base }, { shade: 0.08 });
    for (const at of [111, 118]) a.dot(60, at, 1.5, 1.5, wear.deep, 0.8);
  } else if (age !== 'grown') a.line(`M45.5 ${top + 3}Q60 ${top + 18} 74.5 ${top + 3}`, '#FFFFFF', 3.2, 0.95);
}

function features(a: Art, { sex, age, look }: Someone, skin: Ramp, hair: Ramp, mood: Mood) {
  const { eye, eyesAt: eyes, gap } = HEADS[age];
  const isOld = age === 'old' || age === 'great';
  const isSmall = age === 'child' || age === 'baby';
  const mouth = eyes + (isSmall ? 12 : 14);
  a.cheeks(60, eyes + 8.5, 32, 5, look.skin > 3 ? 0.4 : 0.36);
  if (isOld) for (const side of [-1, 1]) {
    // Years of smiling.
    a.line(`M${n(60 + side * 17)} ${n(eyes - 1)}l${side * 4} -1.700M${n(60 + side * 17)} ${n(eyes + 2)}l${side * 4} 0.7`, skin.shade, 1.3, 0.55);
    if (look.beard !== 'full') a.line(`M${n(60 + side * 10)} ${n(eyes + 9)}Q${n(60 + side * 13.5)} ${n(eyes + 13)} ${n(60 + side * 11.5)} ${n(eyes + 17)}`, skin.shade, 1.3, 0.45);
  }
  if (look.beard === 'full') beard(a, hair, eyes);
  a.dot(60, eyes + 6.5, isSmall ? 2.3 : 3, isSmall ? 1.7 : 2.3, skin.deep, 0.75);
  a.shine(59.2, eyes + 5.3, 1.3, 0.8, -20, 0.5);
  a.eyes(60, eyes, gap, eye, { closed: mood === 'laugh' });
  if (sex === 'f' && mood === 'smile') for (const side of [-1, 1]) a.line(`M${n(60 + side * (gap / 2 + eye * 0.7))} ${n(eyes - eye)}l${n(side * 2.3)} -1.7`, INK, 1.5);
  const brow = mix(hair.deep, INK, look.hair > 4 ? 0.1 : 0.25);
  const lift = eyes - eye * 1.25 - (mood === 'laugh' ? 5.5 : 4);
  for (const side of [-1, 1]) a.line(`M${n(60 + side * (gap / 2 - 4))} ${n(lift)}Q${n(60 + side * (gap / 2 + 0.5))} ${n(lift - 2.8)} ${n(60 + side * (gap / 2 + 5))} ${n(lift + 0.3)}`, brow, sex === 'm' ? 2.5 : 1.7, 0.9);
  if (mood === 'laugh') a.smile(60, mouth - 1.5, isSmall ? 15 : 16, { open: true });
  else a.line(`M${n(60 - 6)} ${n(mouth)}Q60 ${n(mouth + 6)} ${n(60 + 6)} ${n(mouth)}`, look.beard === 'full' ? '#FFFFFF' : mix(skin.shade, '#8E1F4C', 0.45), 2.4);
  if (look.beard) moustache(a, hair, mouth - 3.2);
}

function beard(a: Art, hair: Ramp, eyes: number) {
  const top = eyes + 3;
  a.solid(`M34.5 ${n(top)}C38 ${n(top + 8)} 45 ${n(top + 6.5)} 50 ${n(top + 7)}Q60 ${n(top + 4)} 70 ${n(top + 7)}C75 ${n(top + 6.5)} 82 ${n(top + 8)} 85.5 ${n(top)}C87 ${n(top + 20)} 76 ${n(top + 34)} 60 ${n(top + 34)}C44 ${n(top + 34)} 33 ${n(top + 20)} 34.5 ${n(top)}Z`, hair, { shade: 0.06 });
}

function moustache(a: Art, hair: Ramp, y: number) {
  a.solid(`M60 ${n(y - 1.5)}C64 ${n(y - 5)} 71 ${n(y - 3)} 74 ${n(y + 2.5)}C69 ${n(y + 3.5)} 64 ${n(y + 3.8)} 60 ${n(y + 1.5)}C56 ${n(y + 3.8)} 51 ${n(y + 3.5)} 46 ${n(y + 2.5)}C49 ${n(y - 3)} 56 ${n(y - 5)} 60 ${n(y - 1.5)}Z`, hair, { shade: 0.08 });
}

const FRAMES = ['#E0455A', '#1B46B8', '#0E8F86', '#7F4A33', '#6938D9'];
function glasses(a: Art, age: Age, look: Look) {
  const { eyesAt: y, gap } = HEADS[age];
  const color = FRAMES[(look.wear + look.skin) % FRAMES.length]!;
  const r = gap / 2 - 2;
  for (const side of [-1, 1]) {
    const x = 60 + (side * gap) / 2;
    const lens = look.wear % 3 === 1 ? roundRect(x - r, y - r * 0.8, r * 2, r * 1.7, r * 0.55) : ellipse(x, y, r, r);
    a.flat(lens, '#FFFFFF', 0.2);
    a.line(lens, color, 2.2);
    a.line(`M${n(x + side * r)} ${n(y - 1)}L${n(60 + side * 24)} ${n(y - 2.5)}`, color, 1.9);
    a.line(`M${n(x - r * 0.45)} ${n(y - r * 0.5)}l2.6 -1.7`, '#FFFFFF', 1.7, 0.9);
  }
  a.line(`M${n(60 - gap / 2 + r)} ${n(y - 1)}Q60 ${n(y - 3)} ${n(60 + gap / 2 - r)} ${n(y - 1)}`, color, 2.1);
}
