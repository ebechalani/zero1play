// The things that others hide in, on and behind. Each one is drawn twice: what is behind a thing
// that is inside or below it, and what is in front of it. The origin is the middle of the floor line.
import { draw, ellipse, mix, polygon, RAMPS, roundRect, type Art, type Ramp } from '@zero1/art';
import { SHAPES } from './layout.ts';
import type { MarkId } from './places.ts';

export interface MarkArt {
  back: string;
  front: string;
  /** Where the canvas lies, seen from the origin. */
  box: { x: number; y: number; width: number; height: number };
}

type Draw = (a: Art, mirrored: boolean) => void;

const PINE: Ramp = { light: '#FFE2B0', base: '#F0B466', deep: '#CF8440', shade: '#9A5A2E' };
const WICKER: Ramp = { light: '#FFDFA6', base: '#E9A950', deep: '#C47A32', shade: '#8E5226' };
/** Shade in a hollow. Never black: it is the colour of the thing, only darker. */
const hollow = (a: Art, top: string, bottom: string) => a.linear([[0, top], [1, bottom]], 90);
const fill = (a: Art, d: string, paint: string, opacity = 1) => a.raw(`<path d="${d}" fill="${paint}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`);

const table: [Draw, Draw] = [
  (a) => {
    for (const x of [-78, 62]) a.pill(x, -92, 16, 74, { ...PINE, light: PINE.base, base: PINE.deep, deep: PINE.shade }, { gloss: false });
    // Below a table it is a little darker.
    fill(a, polygon([[-72, -84], [72, -84], [84, -14], [-84, -14]], 0.1), a.linear([[0, '#1E2A5A', 0.26], [1, '#1E2A5A', 0]], 90));
  },
  (a) => {
    for (const x of [-92, 72]) a.pill(x, -100, 21, 104, PINE);
    a.solid(roundRect(-88, -96, 176, 24, 10), { ...PINE, light: PINE.base, base: mix(PINE.base, PINE.deep, 0.45) }, { shade: 0.16 });
    // The edge first, then the surface that we see from slightly above.
    a.solid(roundRect(-104, -118, 208, 30, 15), { light: RAMPS.coral.base, base: RAMPS.coral.deep, deep: '#C2375A', shade: RAMPS.coral.shade }, { shade: 0.12 });
    a.solid('M-88 -128H88C100 -128 104 -118 104 -111C104 -104 98 -100 90 -100H-90C-98 -100 -104 -104 -104 -111C-104 -118 -100 -128 -88 -128Z', { light: '#FFC2B4', base: '#FF8276', deep: '#F2656A', shade: RAMPS.coral.deep }, { shade: 0.05 });
    a.shine(-70, -119, 16, 3.4, -4, 0.75);
    a.shine(-44, -120, 5, 2.6, -4, 0.6);
  },
];

const chair: [Draw, Draw] = [
  (a) => {
    for (const x of [-46, 32]) a.pill(x, -92, 14, 78, { ...RAMPS.turquoise, light: RAMPS.turquoise.deep, base: RAMPS.turquoise.deep, deep: RAMPS.turquoise.shade }, { gloss: false });
    a.solid(roundRect(-58, -196, 116, 112, 34), 'turquoise', { shade: 0.08, inside: () => fill(a, roundRect(-38, -176, 76, 64, 24), RAMPS.turquoise.deep, 0.3) });
    a.pill(-26, -166, 52, 14, { light: '#D6FFF6', base: '#7DE8DA', deep: '#35C9B8', shade: '#0E8F86' }, { gloss: false });
    a.shine(-38, -182, 11, 5, -28, 0.8);
    fill(a, polygon([[-46, -76], [46, -76], [56, -12], [-56, -12]], 0.1), a.linear([[0, '#1E2A5A', 0.24], [1, '#1E2A5A', 0]], 90));
  },
  (a) => {
    for (const x of [-60, 42]) a.pill(x, -96, 18, 100, 'turquoise');
    a.solid(roundRect(-66, -100, 132, 26, 13), { ...RAMPS.turquoise, light: RAMPS.turquoise.base, base: RAMPS.turquoise.deep, deep: RAMPS.turquoise.shade }, { shade: 0.14 });
    a.solid('M-50 -112H50C62 -112 66 -103 66 -96C66 -89 60 -86 54 -86H-54C-60 -86 -66 -89 -66 -96C-66 -103 -62 -112 -50 -112Z', { light: '#C9FFF4', base: '#59DCCB', deep: '#22BCAA', shade: '#0E8F86' }, { shade: 0.06 });
    a.shine(-42, -103, 11, 3, -4, 0.8);
  },
];

const bed: [Draw, Draw] = [
  (a, mirrored) => {
    const m = (x: number, width: number) => (mirrored ? -x - width : x);
    for (const x of [-96, 82]) a.pill(m(x, 14), -72, 14, 58, { ...PINE, light: PINE.deep, base: PINE.deep, deep: PINE.shade }, { gloss: false });
    fill(a, polygon([[-96, -62], [96, -62], [104, -12], [-104, -12]], 0.1), a.linear([[0, '#1E2A5A', 0.3], [1, '#1E2A5A', 0]], 90));
  },
  (a, mirrored) => {
    const m = (x: number, width: number) => (mirrored ? -x - width : x);
    const at = (x: number) => (mirrored ? -x : x);
    a.solid(roundRect(m(-116, 26), -158, 26, 162, 13), PINE, { shade: 0.12 });
    a.solid(roundRect(m(92, 24), -118, 24, 122, 12), PINE, { shade: 0.12 });
    // The mattress, the pillow and a warm blanket with dots.
    a.solid(roundRect(m(-100, 200), -106, 200, 44, 14), 'snow', { shade: 0.1 });
    a.solid(roundRect(-100, -74, 200, 18, 8), PINE, { shade: 0.16 });
    const blanket = mirrored
      ? 'M26 -110H-90C-96 -110 -98 -104 -98 -98V-64H30C38 -64 42 -70 42 -78V-94C42 -104 36 -110 26 -110Z'
      : 'M-26 -110H90C96 -110 98 -104 98 -98V-64H-30C-38 -64 -42 -70 -42 -78V-94C-42 -104 -36 -110 -26 -110Z';
    a.solid(blanket, 'purple', {
      shade: 0.1,
      inside: () => {
        for (const [x, y] of [[0, -76], [30, -92], [60, -76], [86, -94]]) a.dot(at(x), y, 6, 5, '#CDB8FF', 0.9);
        a.raw(`<rect x="${m(-44, 22)}" y="-112" width="22" height="50" fill="#EDE4FF"/>`);
      },
    });
    a.solid(roundRect(m(-92, 54), -126, 54, 28, 14), 'cream', { shade: 0.12 });
    a.shine(m(-80, 14) + 4, -117, 9, 3.6, -8, 0.9);
    a.shine(m(-110, 6) + 2, -136, 3, 12, 0, 0.6);
  },
];

const HONEY: Ramp = { light: '#FFE7A8', base: '#FFC94A', deep: '#F4A02A', shade: '#C9620F' };
const cupboard: [Draw, Draw] = [
  (a) => {
    for (const x of [-64, 50]) a.pill(x, -78, 14, 66, { ...HONEY, light: HONEY.deep, base: HONEY.deep, deep: HONEY.shade }, { gloss: false });
    fill(a, polygon([[-62, -66], [62, -66], [72, -10], [-72, -10]], 0.1), a.linear([[0, '#1E2A5A', 0.28], [1, '#1E2A5A', 0]], 90));
    fill(a, roundRect(-72, -190, 144, 122, 10), hollow(a, '#B5652B', '#E09A4E'));
    fill(a, polygon([[-58, -92], [58, -92], [72, -72], [-72, -72]], 0.05), '#F6C077');
    // Two shirts on a rail, so that everybody sees what it is for.
    a.pill(-70, -178, 140, 6, 'metal', { gloss: false });
    for (const [x, paint] of [[-46, 'turquoise'], [46, 'pink']] as const) {
      a.line(`M${x} -177v8`, '#8593C4', 3);
      a.solid(`M${x - 9} -168H${x + 9}L${x + 22} -158L${x + 16} -146L${x + 11} -149V-116C${x + 11} -112 ${x + 9} -110 ${x + 6} -110H${x - 6}C${x - 9} -110 ${x - 11} -112 ${x - 11} -116V-149L${x - 16} -146L${x - 22} -158Z`, paint, { shade: 0.1 });
    }
  },
  (a) => {
    for (const x of [-78, 60]) a.pill(x, -84, 18, 88, HONEY);
    // The frame has a hole, so its four sides are drawn one by one.
    a.solid(roundRect(-82, -196, 13, 132, 6), HONEY, { shade: 0.2 });
    a.solid(roundRect(69, -196, 13, 132, 6), { ...HONEY, light: HONEY.base }, { shade: 0.3 });
    a.solid(roundRect(-82, -80, 164, 18, 9), HONEY, { shade: 0.16 });
    a.solid('M-74 -204H74C84 -204 88 -197 88 -191C88 -184 84 -180 78 -180H-78C-84 -180 -88 -184 -88 -191C-88 -197 -84 -204 -74 -204Z', { light: '#FFF4CC', base: '#FFD873', deep: '#FFC03C', shade: HONEY.deep }, { shade: 0.08 });
    a.shine(-60, -195, 14, 3.2, -3, 0.85);
    // The doors are wide open. Their outer edges are closer to us.
    for (const side of [-1, 1]) {
      const [near, far] = [side * 110, side * 80];
      a.solid(polygon([[far, -182], [near, -192], [near, -54], [far, -66]], 0.12), side < 0 ? HONEY : { light: '#FFD873', base: '#FBB93A', deep: HONEY.deep, shade: HONEY.shade }, { shade: 0.12 });
      fill(a, polygon([[far + side * 7, -168], [near - side * 6, -174], [near - side * 6, -72], [far + side * 7, -80]], 0.2), HONEY.deep, 0.28);
      a.ball(near - side * 7, -124, 4, 5, 'coral', { gloss: false });
    }
  },
];

const BOX_IN: Ramp = { light: '#3E7BEB', base: '#1F56B8', deep: '#1B46B8', shade: '#1E2F86' };
const box: [Draw, Draw] = [
  (a) => {
    a.solid(polygon([[-58, -116], [58, -116], [78, -80], [-78, -80]], 0.12), BOX_IN, { shade: 0 });
    fill(a, polygon([[-54, -110], [54, -110], [70, -70], [-70, -70]], 0.1), hollow(a, '#1E3F98', '#16307A'));
    a.pill(-62, -120, 124, 10, 'blue', { gloss: false });
    fill(a, roundRect(-74, -80, 148, 76, 14), '#16307A');
  },
  (a) => {
    a.solid('M-78 -78C-78 -84 -74 -88 -68 -88H68C74 -88 78 -84 78 -78L72 -8C71 0 66 4 58 4H-58C-66 4 -71 0 -72 -8Z', 'blue', {
      shade: 0.08,
      inside: () => {
        fill(a, 'M-80 -40H80V-18H-80Z', '#93B8FF', 0.35);
        for (const x of [-46, 0, 46]) a.raw(`<circle cx="${x}" cy="-50" r="15" fill="${x === 0 ? '#FBBF24' : '#FF8FBC'}"/><circle cx="${x}" cy="-50" r="6.5" fill="#2563EB"/>`);
      },
    });
    a.pill(-84, -94, 168, 17, { light: '#BDD4FF', base: '#5E93FA', deep: '#2563EB', shade: '#1B46B8' });
    a.shine(-60, -70, 12, 4.4, -12, 0.6);
  },
];

const weave = (a: Art, top: number, rows: number, inset: (y: number) => number) => {
  for (let row = 0; row < rows; row++) {
    const y = top + row * 15;
    const reach = inset(y);
    for (let i = 0; i < 9; i++) {
      const width = (reach * 2) / 8;
      const x = -reach + width * (i - (row % 2 ? 0.5 : 0));
      a.raw(`<rect x="${Math.round(x + 1.5)}" y="${y}" width="${Math.round(width - 3)}" height="12" rx="6" fill="${i % 2 ? '#F6C779' : '#DD9640'}" opacity=".85"/>`);
    }
  }
};
const basket: [Draw, Draw] = [
  (a) => {
    a.raw(`<path d="${ellipse(0, -84, 78, 26)}" fill="${hollow(a, '#8E5226', '#6B3A20')}"/>`);
    a.raw(`<path d="M-76 -84A76 24 0 0 1 76 -84" fill="none" stroke="${WICKER.deep}" stroke-width="11" stroke-linecap="round"/><path d="M-76 -86A76 24 0 0 1 76 -86" fill="none" stroke="${WICKER.base}" stroke-width="7" stroke-linecap="round"/>`);
    fill(a, 'M-72 -84C-70 -40 -64 -8 -48 -2H48C64 -8 70 -40 72 -84Z', '#6B3A20');
  },
  (a) => {
    a.solid('M-78 -84C-60 -58 60 -58 78 -84C78 -46 72 -20 62 -6C58 1 50 5 42 5H-42C-50 5 -58 1 -62 -6C-72 -20 -78 -46 -78 -84Z', WICKER, { shade: 0.09, inside: () => weave(a, -74, 6, (y) => 74 + (y + 74) * -0.14) });
    a.raw(`<path d="M-76 -84A76 24 0 0 0 76 -84" fill="none" stroke="${WICKER.shade}" stroke-width="15" stroke-linecap="round" opacity=".55" transform="translate(0 4)"/>`);
    a.tube('M-76 -84A76 24 0 0 0 76 -84', 14, WICKER);
  },
];

const WALL: Ramp = { light: '#FFFFFF', base: '#FFF0D2', deep: '#F4CF97', shade: '#D9A25E' };
const house: [Draw, Draw] = [
  (a) => {
    fill(a, roundRect(-58, -118, 116, 120, 20), hollow(a, '#8A4A2E', '#C27A45'));
    fill(a, polygon([[-46, -20], [46, -20], [58, 4], [-58, 4]], 0.05), '#E0A060');
  },
  (a) => {
    const wall = 'M-88 -120H88V-8C88 0 84 4 76 4H46V-62C46 -96 24 -112 0 -112C-24 -112 -46 -96 -46 -62V4H-76C-84 4 -88 0 -88 -8Z';
    a.solid(wall, WALL, { shade: 0.05 });
    a.raw(`<path d="M46 2V-62C46 -96 24 -112 0 -112C-24 -112 -46 -96 -46 -62V2" fill="none" stroke="${RAMPS.turquoise.deep}" stroke-width="12"/><path d="M44 1V-62C44 -95 23 -111 -1 -111C-25 -111 -47 -95 -47 -62V1" fill="none" stroke="#3FD0BF" stroke-width="8"/>`);
    a.solid('M-104 -124C-108 -124 -110 -128 -107 -132L-74 -180C-68 -190 -60 -194 -50 -194H50C60 -194 68 -190 74 -180L107 -132C110 -128 108 -112 100 -112H-100C-106 -112 -108 -118 -104 -124Z', 'coral', {
      shade: 0.09,
      inside: () => {
        for (const [y, shift] of [[-172, 0], [-150, 16], [-128, 0]]) for (let x = -128 + shift; x < 128; x += 32) a.raw(`<path d="M${x} ${y}a16 15 0 0 0 32 0" fill="none" stroke="#C93E5B" stroke-width="4" opacity=".45"/>`);
      },
    });
    a.shine(-62, -180, 14, 4.6, -26, 0.75);
  },
];

const tree: [Draw, Draw] = [
  () => {},
  (a) => {
    a.solid('M-22 -150C-20 -90 -22 -40 -40 -8C-46 2 -38 6 -28 3C-18 0 -8 4 0 5C10 4 18 0 28 3C38 6 46 2 40 -8C22 -40 20 -90 22 -150Z', 'bark', { shade: 0.14 });
    a.line('M-6 -96q-3 26 -2 44', '#7F4A33', 5, 0.55);
    a.line('M9 -62q-2 18 1 30', '#7F4A33', 5, 0.5);
    a.ball(-52, -150, 46, 42, 'forest', { gloss: false });
    a.ball(54, -152, 46, 42, 'forest', { gloss: false });
    a.ball(0, -188, 78, 76, 'leaf', { shade: 0.09 });
    for (const [x, y] of [[-40, -196], [10, -160], [44, -204], [-8, -234]]) a.ball(x, y, 8.5, 8.5, 'coral', { shade: 0.16 });
  },
];

const DRAWN: Record<MarkId, [Draw, Draw]> = { table, chair, bed, cupboard, box, basket, house, tree };

const ready = new Map<string, MarkArt>();
/** Drawn when it is needed for the first time. Only a bed looks different from the other side. */
export function markArt(id: MarkId, mirrored: boolean): MarkArt {
  const isTurned = id === 'bed' && mirrored;
  const key = `${id}${isTurned ? '-turned' : ''}`;
  let art = ready.get(key);
  if (!art) {
    const { half, height } = SHAPES[id];
    const view = { x: -half - 14, y: -height - 14, width: 2 * half + 28, height: height + 30 };
    const [back, front] = DRAWN[id].map((paint, i) => draw(`where-${key}-${i}`, (a) => a.group(`translate(${-view.x} ${-view.y})`, () => paint(a, isTurned)), view.width, view.height));
    art = { back, front, box: view };
    ready.set(key, art);
  }
  return art;
}
