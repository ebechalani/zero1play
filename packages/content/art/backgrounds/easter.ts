/**
 * The background of the Easter theme: a garden early in the morning, just before the
 * children come to look for eggs. The stage is the same as in the worlds and in the other
 * themes: 1600 by 900, a calm centre and a level ground at about 88 % of the height.
 */
import { background, type Drawing } from '../define.ts';
import { Art, mix, pathBox, polygon, RAMPS, roundRect, type Paint, type Ramp } from '../../../art/src/kit.ts';
import { hazed, smoothLine } from '../../../art/src/scenery.ts';

type Point = [number, number];
type Stops = [number, string, number?][];
type Spot = readonly [x: number, y: number, size: number];

const { PI, abs, cos, hypot, sin } = Math;
const round = (value: number) => Math.round(value * 10) / 10;
const pair = ([x, y]: Point) => `${round(x)} ${round(y)}`;

/** Whole numbers are precise enough for big shapes and keep the files small. */
const neat = (d: string) => d.replace(/-?\d+\.\d+/g, (value) => String(Math.round(Number(value))));

/** The same "random" numbers on every build. */
function dice(seed: number) {
  let state = seed;
  return (from: number, to: number) => {
    state = (state * 16807) % 2147483647;
    return from + (state / 2147483647) * (to - from);
  };
}

/** Moves, turns and scales a path that is written in pairs of absolute numbers. */
function put(d: string, x: number, y: number, turn = 0, k = 1): string {
  const [c, s] = [cos((turn * PI) / 180) * k, sin((turn * PI) / 180) * k];
  return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, px, py) => pair([x + px * c - py * s, y + px * s + py * c]));
}

const ROUND = ' stroke-linecap="round" stroke-linejoin="round"';

/** A background whose lines all have round ends. That is written down once and not at every line, which keeps the file small. */
function scene(id: string, content: (a: Art) => void): Drawing {
  const drawing = background(id, content);
  return { ...drawing, svg: () => drawing.svg().replaceAll(ROUND, '').replace(/^(<svg[^>]*>)([^]*)(<\/svg>)/, `$1<g${ROUND}>$2</g>$3`) };
}

/* ---------- colours ---------- */

/** Painted wood: white in the sun, lilac in the shade. */
const WHITE: Ramp = { light: '#FFFFFF', base: '#FFFAF4', deep: '#D3C8E8', shade: '#A99ACB' };
const CHERRY: Ramp = { light: '#FFE4EF', base: '#FFB5D2', deep: '#E67FB2', shade: '#B5589A' };
const APPLE: Ramp = { light: '#FFFFFF', base: '#FFE4EC', deep: '#EDA9C8', shade: '#C98BB5' };
const CLAY: Ramp = { light: '#FFCBA6', base: '#EC8D5E', deep: '#C25F49', shade: '#8B3F3E' };
const STALK: Ramp = { light: '#B9EA8E', base: '#4FB768', deep: '#278C64', shade: '#176858' };
/** Shadow on grass. */
const SHADE = '#1E6B45';

/* ---------- light and air ---------- */

/** A soft light or a soft shade that fades out evenly, without a visible edge. */
function glow(a: Art, x: number, y: number, rx: number, ry: number, color: string, opacity: number) {
  a.dot(x, y, rx, ry, a.radial([[0, color, opacity], [0.3, color, opacity * 0.7], [0.65, color, opacity * 0.2], [1, color, 0]]));
}

/** Soft air between two layers of depth. */
function mist(a: Art, y: number, height: number, color: string, opacity: number) {
  a.flat(`M0 ${y - height / 2}H1600V${y + height / 2}H0Z`, a.linear([[0, color, 0], [0.5, color, opacity], [1, color, 0]]));
}

/** Many tiny round dots in one path. */
function specks(a: Art, points: readonly Point[], size: number, color: string, opacity = 1) {
  a.line(points.map((one) => `M${pair(one)}h.1`).join(''), color, size, opacity);
}

/** A morning cloud, 300 wide: round heads on a flat base that has the peach of the horizon. */
function cloud(b: Art) {
  const heads = b.radial([[0, '#FFFFFF', 0.95], [0.5, '#FFFFFF', 0.5], [1, '#FFFFFF', 0]], 0.44, 0.4, 0.56);
  mass(b, 'M-138 0C-180 0 -184 -48 -142 -54C-142 -86 -104 -98 -82 -82C-68 -124 0 -128 18 -86C44 -106 88 -92 90 -58C138 -66 158 0 112 0Z', { light: '#FFF8F4', base: '#FFF4EF', deep: '#F6D3D6', shade: '#E0B4C8' }, 13, () => {
    for (const [x, y, r] of [[-134, -20, 40], [-108, -58, 40], [-34, -72, 56], [56, -56, 44], [112, -22, 40]] as const) b.dot(x, y, r, r, heads);
  }, [-0.3, -1]);
}

/* ---------- volume ---------- */

/** A closed shape with volume, like `solid` in the kit. The outline is stored only once, and the shade is `px` wide, whatever the size of the shape. */
function mass(a: Art, d: string, paint: Paint, px: number, inside?: () => void, [lx, ly]: Point = [-0.7, -0.85]) {
  const r = hazed(paint);
  const shape = a.def((id) => `<path id="${id}" d="${d}"/>`);
  const clip = a.def((id) => `<clipPath id="${id}"><use href="#${shape}"/></clipPath>`);
  const layer = (fill: string, k: number) => a.raw(`<use href="#${shape}" fill="${fill}"${k ? ` transform="translate(${round(lx * px * k)} ${round(ly * px * k)})"` : ''}/>`);
  a.raw(`<g clip-path="url(#${clip})">`);
  layer(r.deep, 0);
  layer(mix(r.deep, r.base, 0.55), 0.55);
  layer(a.volume(r), 1);
  inside?.();
  a.raw('</g>');
}

/** A light version of `mass` for simple blocks and stones: the lit part is the shape itself, shrunk towards the sun. */
function lump(a: Art, d: string, paint: Paint, px: number) {
  const r = hazed(paint);
  const box = pathBox(d);
  const [kx, ky] = [1 - (px * 0.9) / (box.w * 0.72), 1 - (px * 1.05) / (box.h * 0.78)].map((k) => Math.round(k * 1000) / 1000);
  a.flat(d, r.deep);
  a.raw(`<path d="${d}" fill="${a.volume(r)}" transform="translate(${round((box.x + box.w * 0.28) * (1 - kx))} ${round((box.y + box.h * 0.22) * (1 - ky))}) scale(${kx} ${ky})"/>`);
}

/** Draws something once and places it as often as needed. `paint` holds attributes that the drawing takes over, such as `fill` and `color`. */
type Stamp = (transform: string, paint?: string, into?: Art) => void;
function stamp(a: Art, name: string, content: (part: Art) => void): Stamp {
  const part = new Art(`${a.name}-${name}`, a.width, a.height);
  content(part);
  const id = a.def((key) => `<g id="${key}">${part.inner()}</g>`);
  return (transform, paint = '', into = a) => into.raw(`<use href="#${id}"${transform && ` transform="${transform}"`}${paint && ` ${paint}`}/>`);
}

/* ---------- ground ---------- */

/** Ground from edge to edge. `ridge` is the skyline, `stops` run from the ridge to `bottom`. */
function land(a: Art, ridge: Point[], bottom: number, stops: Stops, rim?: { color: string; width: number; opacity?: number }, inside?: () => void) {
  const line = neat(smoothLine(ridge));
  const d = `${line}L${ridge[ridge.length - 1][0]} ${bottom}L${ridge[0][0]} ${bottom}Z`;
  a.flat(d, a.linear(stops));
  if (!rim && !inside) return;
  a.clip(d, () => {
    inside?.();
    if (rim) a.line(line, rim.color, rim.width, rim.opacity ?? 0.7);
  });
}

/** A tuft of long grass, 60 wide and 46 high. Something can hide behind it. */
function grass(b: Art) {
  const blades = (list: readonly Spot[]) => list.map(([x, lean, high]) => {
    const foot = 3 - (x / 13) ** 2;
    const [bx, by] = [x + lean * 0.12, foot - high * 0.56];
    return `M${pair([x - 4.8, foot])}Q${pair([bx - 4.2, by])} ${pair([x + lean, foot - high])}Q${pair([bx + 4.6, by])} ${pair([x + 4.8, foot])}Z`;
  }).join('');
  glow(b, 3, 2, 36, 9, SHADE, 0.45);
  b.flat(blades([[-19, -13, 27], [-11, -9, 39], [0, 2, 47], [10, 10, 38], [19, 15, 26]]), b.linear([[0, '#63C56C'], [1, '#2F9A5B']]));
  b.flat(blades([[-15, -13, 20], [-5, -5, 32], [6, 8, 30], [15, 14, 19]]), b.linear([[0, '#B4E785'], [1, '#4FB765']]));
}

/* ---------- blossom ---------- */

const five = (d: string) => [0, 72, 144, 216, 288].map((turn) => put(d, 0, 0, turn)).join('');
/** The five petals of a cherry blossom, each with the small notch at its tip. 34 wide. */
const PETALS = five('M0 -1.5C-3 -4 -7.6 -7.6 -7.4 -12C-7.2 -15.6 -3.4 -17.2 0 -14.9C3.4 -17.2 7.2 -15.6 7.4 -12C7.6 -7.6 3 -4 0 -1.5Z');

/** A blossom in full. `petals` is the stamp of its outline. */
function blossom(b: Art, petals: Stamp) {
  petals('translate(1 1.9)', 'fill="#D2609F" opacity=".42"', b);
  b.dot(0, 0, 6, 6, '#FFA9CB');
  petals('', `fill="${b.radial([[0, '#FF8DBC'], [0.3, '#FFC4DC'], [0.6, '#FFF0F6'], [1, '#FFFFFF']])}"`, b);
  b.line(five('M0 -1L-1.6 -6.4M0 -1L2.4 -5.4'), '#EE6BA2', 0.9);
  specks(b, [0, 72, 144, 216, 288].flatMap((turn): Point[] => [[-1.6, -6.6], [2.5, -5.6]].map(([x, y]) => put(`${x} ${y}`, 0, 0, turn).split(' ').map(Number) as Point)), 2.1, '#FFC64D');
}

/** The paints of a `pompom`. */
const tone = (a: Art, r: Ramp) => `fill="${a.volume(r)}" color="${r.deep}"`;

/**
 * A ball of blossoms or leaves with its own light and shade. It takes its colours from the
 * place where it stands: `fill` is its lit side, `color` its shade. A few flowers are drawn
 * in full, others are only hinted at, as the eye would see them.
 */
function pompom(a: Art, name: string, rx: number, ry: number, bumps: number, seed: number, flowers?: { full: Stamp; hint: Stamp; at: readonly Spot[]; hints: readonly Spot[]; dim: readonly Spot[] }): Stamp {
  const dusk = flowers ? 0.3 : 0.13;
  const roll = dice(seed);
  const ring = Array.from({ length: bumps }, (_, i): Point => {
    const t = ((i + roll(-0.2, 0.2)) / bumps) * 2 * PI;
    const far = roll(0.94, 1.04);
    return [Math.round(cos(t) * rx * far), Math.round(sin(t) * ry * far)];
  });
  const arcs = ring.map((from, i) => {
    const to = ring[(i + 1) % bumps];
    const r = Math.round(hypot(to[0] - from[0], to[1] - from[1]) * roll(0.52, 0.6));
    return `A${r} ${r} 0 0 1 ${to[0]} ${to[1]}`;
  });
  return stamp(a, name, (b) => {
    const shape = b.def((id) => `<path id="${id}" d="M${ring[0][0]} ${ring[0][1]}${arcs.join('')}Z"/>`);
    const clip = b.def((id) => `<clipPath id="${id}"><use href="#${shape}"/></clipPath>`);
    b.raw(`<g clip-path="url(#${clip})"><use href="#${shape}" fill="currentColor"/><use href="#${shape}" transform="translate(-5 -7)"/>`);
    b.dot(rx * 0.5, ry * 0.62, rx * 0.9, ry * 0.72, a.radial([[0, '#A8479A', dusk], [1, '#A8479A', 0]]));
    b.dot(-rx * 0.34, -ry * 0.4, rx * 0.72, ry * 0.62, a.radial([[0, '#FFFFFF', 0.62], [1, '#FFFFFF', 0]]));
    const all = (list: readonly Spot[], one: Stamp) => list.forEach(([x, y, k], i) => one(`translate(${x} ${y}) rotate(${(i * 47) % 72}) scale(${k})`, '', b));
    if (flowers) {
      b.raw('<g fill="#fff" opacity=".42">');
      all(flowers.hints, flowers.hint);
      b.raw('</g><g fill="#C94F97" opacity=".2">');
      all(flowers.dim, flowers.hint);
      b.raw('</g>');
    }
    b.raw('</g>');
    if (flowers) all(flowers.at, flowers.full);
  });
}

/* ---------- eggs ---------- */

/** An egg, 100 high, around its middle. */
const EGG = 'M0 -50C18 -50 38 -15 38 10C38 35 21 50 0 50C-21 50 -38 35 -38 10C-38 -15 -18 -50 0 -50Z';

/** A band around the egg, between two heights. */
const band = (from: number, to: number) => `M-44 ${from}Q0 ${from + 15} 44 ${from}V${to}Q0 ${to + 15} -44 ${to}Z`;
/** A zigzag around the egg. */
const zigzag = (y: number, swing = 8) => Array.from({ length: 9 }, (_, i) => `${i ? 'L' : 'M'}${-44 + i * 11} ${round(y + 7.5 * (1 - ((i - 4) / 4) ** 2) + (i % 2 ? -swing : swing))}`).join('');
/** Dots around the egg. */
const ringOf = (y: number, count: number, shift = 0): Point[] => Array.from({ length: count }, (_, i) => {
  const lon = ((i + 0.5 + shift) / count - 0.5) * PI;
  return [sin(lon) * 37, y + 7.5 * cos(lon)];
});

/** A painted egg. (x, y) is its middle, `s` its height in hundredths. */
function egg(a: Art, x: number, y: number, s: number, turn: number, paint: Paint, pattern: () => void) {
  const r = hazed(paint);
  a.group(`translate(${x} ${y}) rotate(${turn}) scale(${s})`, () => {
    mass(a, EGG, r, 7, () => {
      pattern();
      a.flat(EGG, a.radial([[0.56, r.shade, 0], [1, r.shade, 0.6]], 0.36, 0.34, 0.78));
    });
    a.shine(-16, -20, 5.5, 13, 24, 0.85);
  });
}

/* ---------- things of the garden ---------- */

/** The line of the fence. It comes closer to us towards both sides, like open arms around the garden. */
const edge = (x: number) => 712 + 38 * ((x - 800) / 800) ** 2;
/** The size of things along that line. */
const near = (x: number) => 1 + 0.42 * ((x - 800) / 800) ** 2;

/** One pale of the fence, 78 high, on its foot. The low sun throws its long shadow over the grass. */
function pale(b: Art) {
  b.line('M3 4L38 24', SHADE, 11.6, 0.14);
  b.flat('M-9 3V-58C-9 -68 -4 -75 0 -79C4 -75 9 -68 9 -58V3Z', '#C9BDE3');
  b.flat('M-9 3V-58C-9 -68 -4 -75 0 -79C3 -76 5 -69 5.4 -58V3Z', b.linear([[0, '#FFFFFF'], [0.65, '#FFF8F3'], [1, '#E8E9DA']]));
}

/** A white arch over the path, with a climbing plant in bloom. (x, y) is the middle of its foot. */
function arch(a: Art, x: number, y: number, petals: Stamp) {
  const [half, high] = [76, 152];
  const hoop = (dx: number, dy: number, r: number) => `M${x - r + dx} ${y + dy}V${y - high + dy}A${r} ${r} 0 0 1 ${x + r + dx} ${y - high + dy}V${y + dy}`;
  /** A point beside the hoop: 0 is its left foot, 1 its right one. Positive `out` is outside. */
  const on = (t: number, out = 0): Point => {
    const way = t * (high * 2 + PI * half);
    if (way < high) return [x - half - out, y - way];
    const turn = (way - high) / half;
    if (turn > PI) return [x + half + out, y - high + (turn - PI) * half];
    return [x - cos(turn) * (half + out), y - high - sin(turn) * (half + out)];
  };
  a.line(hoop(16, -9, half - 2), '#CBBEE2', 10);
  a.line([0.08, 0.15, 0.22, 0.29, 0.37, 0.45, 0.55, 0.63, 0.71, 0.78, 0.85, 0.92].map((t) => `M${pair(on(t))}l16 -9`).join(''), '#E6DDF1', 7);
  a.tube(hoop(0, 0, half), 15, WHITE);
  // The plant climbs up on the left and hangs down on the right. It is soft in the morning air, because games are played in front of it.
  const soft = (color: string) => mix(color, '#FFF3E0', 0.3);
  const sprig = stamp(a, 'v', (b) => {
    b.flat('M0 0C-2 -11 8 -21 24 -21C24 -8 14 2 0 0Z', soft('#4DB568'));
    b.flat('M0 0C-12 -4 -18 -16 -14 -30C-2 -26 5 -13 0 0Z', soft('#8FD873'));
  });
  const bloom = stamp(a, 'o', (b) => {
    petals('translate(1 1.9)', `fill="${soft('#D98BB4')}" opacity=".6"`, b);
    petals('', 'fill="#FFFAF7"', b);
    b.dot(0, 0, 6.4, 6.4, '#FFBBD3');
    b.dot(0, 0, 2.6, 2.6, '#FFD98A');
  });
  const roll = dice(19);
  const vine = Array.from({ length: 28 }, (_, i) => 0.03 + (i / 27) * 0.74);
  const beads = (size: number, reach: number, dx: number, dy: number, color: string) => specks(a, vine.map((t): Point => {
    const [px, py] = on(t, roll(-reach, reach));
    return [Math.round(px + dx), Math.round(py + dy)];
  }), size, soft(color));
  beads(25, 8, 3, 4, '#5DB37A');
  beads(21, 9, 0, 0, '#86CC82');
  beads(11, 10, -3, -4, '#B4E392');
  const place = (t: number, out: number) => `translate(${on(t, out).map(Math.round).join(' ')})`;
  vine.forEach((t, i) => {
    if (i % 2 === 0) sprig(`${place(t, roll(-13, 13))} rotate(${Math.round(roll(0, 360))}) scale(.8)`);
  });
  const blooms = [[0.07, 4, 0.6], [0.11, -7, 0.8], [0.17, 7, 0.7], [0.225, -5, 0.6], [0.25, 8, 0.8], [0.315, -7, 0.6], [0.34, 6, 0.8], [0.375, -4, 0.7], [0.445, 5, 0.6], [0.505, -5, 0.8], [0.53, 9, 0.6], [0.6, 0, 0.7], [0.635, 9, 0.8], [0.65, -9, 0.6], [0.71, 3, 0.7], [0.75, -7, 0.8]];
  blooms.forEach(([t, out, k], i) => bloom(`${place(t, out)} rotate(${(i * 31) % 72}) scale(${k})`));
}

/** A nesting box of wood that hangs from a branch. (x, y) is the point where its cord is tied, `drop` the length of the cord. */
function birdhouse(a: Art, x: number, y: number, drop: number, s: number, turn: number) {
  const wood: Ramp = { light: '#FFE7BC', base: '#EDB873', deep: '#BF7F47', shade: '#83502F' };
  a.group(`translate(${x} ${y}) rotate(${turn})`, () => {
    a.line(`M0 0V${drop + 8}`, '#C99A6B', 4.4);
    a.line('M3 -46C-5 -32 -6 -14 -1 1', '#6B3F3A', 8);
    a.line('M3 -46C-5 -32 -6 -14 -1 1', '#EBCB9C', 4.6);
    a.dot(0, 3, 4.6, 5, '#C99A6B');
    a.dot(-1, 2, 3, 3.2, '#EBCB9C');
    a.group(`translate(0 ${drop + 126 * s}) scale(${s})`, () => {
      // The side in the shade, then the front with its gable
      a.flat('M36 -2L56 -14V-74L36 -66Z', a.linear([[0, wood.deep], [1, mix(wood.deep, wood.shade, 0.5)]]));
      mass(a, 'M-38 0V-64L0 -108L38 -64V0Z', wood, 6, () => a.line('M-19 -92V2M0 -112V2M19 -92V2', wood.deep, 2.4, 0.4));
      lump(a, 'M-46 -3H40L62 -16V-10L42 7H-46Z', wood, 3);
      a.dot(0, -52, 18, 18, wood.shade);
      a.dot(1.4, -50.6, 14.6, 14.6, '#47292A');
      a.dot(2.5, -19, 5.6, 5.6, wood.shade, 0.6);
      a.ball(0, -22, 5.4, 5.4, wood, { gloss: false, shade: 0.14 });
      // The roof: two boards
      a.flat('M0 -122L18 -130L76 -72L58 -58Z', a.linear([[0, RAMPS.coral.base], [1, RAMPS.coral.deep]], 60));
      lump(a, 'M-4 -121L-60 -60C-62 -54 -54 -48 -48 -51L0 -104L48 -51C54 -48 62 -54 60 -60L4 -121C2 -124 -2 -124 -4 -121Z', 'coral', 4);
    });
  });
}

/** A flower pot. (x, y) is the middle of its foot, 76 high. */
function pot(a: Art, x: number, y: number, s: number, paint: Paint, turn = 0) {
  const r = hazed(paint);
  a.group(`translate(${x} ${y}) rotate(${turn}) scale(${s})`, () => {
    mass(a, 'M-40 -62L-31 0C-28 7 28 7 31 0L40 -62Z', r, 8, () => a.flat('M-44 -64H44V-50H-44Z', r.shade, 0.32));
    lump(a, roundRect(-47, -78, 94, 22, 8), r, 4);
    a.shine(-30, -69, 9, 3.4, 0, 0.55);
    a.shine(-25, -32, 3.4, 13, -8, 0.45);
  });
}

/** Pansies over a tuft of leaves, for a pot. (x, y) is the middle of its foot. */
function pansies(a: Art, x: number, y: number, s: number) {
  const leaf = 'M0 4C-13 -6 -15 -30 0 -46C15 -30 13 -6 0 4Z';
  const fan = (turns: number[], k: number) => turns.map((turn) => put(leaf, x + sin((turn * PI) / 180) * 16 * s, y - 6 * s, turn, k * s)).join('');
  a.flat(fan([-104, -72, -36, 0, 38, 74, 106], 1.16), '#2E9A5E');
  a.flat(fan([-88, -54, -18, 20, 56, 90], 1.02), a.linear([[0, '#8ED873'], [1, '#43B062']]));
  const heads: [number, number, number][] = [[-34, -26, 0], [34, -28, 1], [0, -22, 0], [-18, -52, 1], [20, -54, 0], [50, -8, 0], [-52, -4, 1]];
  for (const [dx, dy, kind] of heads) {
    const [petal, shade] = kind ? ['#FFE58A', '#F0A83A'] : ['#A98BF7', '#6B45D6'];
    a.group(`translate(${round(x + dx * s)} ${round(y + dy * s)}) rotate(${dx * 0.4}) scale(${s})`, () => {
      const petals: Point[] = [[-7, -8], [7, -8], [-10, 3], [10, 3], [0, 9]];
      specks(a, petals.map(([px, py]): Point => [px + 1.4, py + 2]), 18, shade);
      specks(a, petals, 17, petal);
      a.flat('M0 1C-5 -3 -8 1 -9 5C-5 5 -4 5 -3 10C-1 12 1 12 3 10C4 5 5 5 9 5C8 1 5 -3 0 1Z', kind ? '#8B5CF6' : '#4B2AA6', 0.85);
      a.dot(0, 1.5, 3.2, 2.8, '#FFC22B');
    });
  }
}

/** The outlines of flagstones. `rows` are the joints across the path: height, left end, right end. */
function flagstones(rows: readonly (readonly [number, number, number])[], seed: number): string[] {
  const roll = dice(seed);
  return rows.slice(1).flatMap((low, i) => {
    const high = rows[i];
    const deep = low[0] - high[0];
    const cuts = i % 2 ? [0.03, roll(0.29, 0.37), roll(0.62, 0.7), 0.97] : [0.03, roll(0.42, 0.56), 0.97];
    const joint = (deep * 0.13) / (low[2] - low[1]);
    return cuts.slice(1).map((to, j) => {
      const at = (u: number, v: number): Point => {
        const [y, left, right] = [0, 1, 2].map((k) => high[k] + (low[k] - high[k]) * v);
        return [left + (right - left) * (u + roll(-0.012, 0.012)), y + deep * roll(-0.05, 0.05)];
      };
      const [from, end] = [cuts[j] + joint, to - joint];
      const middle = (from + end) / 2;
      const [top, foot] = i < 3 ? [[], []] : [[at(middle, 0.05)], [at(middle, 0.95)]];
      return neat(polygon([at(from, 0.1), ...top, at(end, 0.1), at(end + joint * 0.3, 0.5), at(end, 0.9), ...foot, at(from, 0.9), at(from - joint * 0.3, 0.5)], 0.42));
    });
  });
}

/** A watering can. Somebody has hidden an egg in it. (x, y) is the middle of its foot. */
function wateringCan(a: Art, x: number, y: number, s: number, paint: Paint, hidden: () => void) {
  const r = hazed(paint);
  glow(a, x + 16 * s, y + 2 * s, 100 * s, 15 * s, SHADE, 0.62);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.tube('M-36 -64C-84 -84 -92 -22 -44 -14', 10, r);
    a.tube('M40 -24C70 -34 82 -62 104 -86', 15, r);
    a.dot(0, -72, 43, 11, r.deep);
    a.dot(1, -70.6, 36, 8, r.shade);
    a.clip('M-60 -190H60V-72H43A43 11 0 0 1 -43 -72H-60Z', hidden);
    mass(a, 'M-43 -72A43 11 0 0 0 43 -72L47 -6C47 7 -47 7 -47 -6Z', r, 8, () => a.line('M-47 -21Q0 -8 49 -21M-46 -50Q0 -36 46 -50', r.deep, 4, 0.5));
    a.tube('M-34 -70C-34 -122 34 -122 34 -70', 9, r);
    a.group('translate(108 -92) rotate(40)', () => {
      lump(a, 'M-7 12L-22 -8H22L7 12Z', r, 3);
      a.dot(0, -8, 22, 7, r.light);
      specks(a, [[-12, -8], [-4, -10], [4, -10], [12, -8], [-6, -6], [6, -6]], 3, r.shade, 0.8);
    });
    a.shine(-26, -36, 5, 13, 4, 0.55);
  });
}

/* ---------- spring flowers ---------- */

/** The cup of a tulip: five petals, 58 wide and 60 high. Its stalk begins at (0, 0). */
function tulip(b: Art, r: Ramp) {
  const back = b.linear([[0, mix(r.base, r.deep, 0.5)], [1, mix(r.deep, r.shade, 0.3)]]);
  b.flat('M-2 -4C-20 -10 -23 -34 -11 -57C-3 -48 2 -36 2 -4ZM2 -4C20 -10 23 -34 11 -57C3 -48 -2 -36 -2 -4Z', back);
  b.flat('M1 0C-21 -1 -33 -17 -29 -38C-28 -46 -26 -51 -22 -55C-9 -45 0 -26 1 0Z', b.linear([[0, r.light], [0.5, r.base], [1, mix(r.base, r.deep, 0.5)]], 60));
  b.flat('M-1 0C21 -1 33 -17 29 -38C28 -46 26 -51 22 -55C9 -45 0 -26 -1 0Z', b.linear([[0, r.base], [0.5, mix(r.base, r.deep, 0.5)], [1, r.deep]], 50));
  b.flat('M0 1C-16 -1 -20 -18 -15 -34C-12 -42 -6 -48 0 -53C6 -48 12 -42 15 -34C20 -18 16 -1 0 1Z', b.linear([[0, mix(r.base, r.light, 0.55)], [0.45, r.base], [1, r.deep]], 58));
  b.shine(-21, -34, 2.6, 8.5, 10, 0.75);
  b.line('M-10 -34C-8 -40 -4 -44 0 -48', '#FFFFFF', 1.8, 0.5);
}

/** The flower of a daffodil: six petals, and a trumpet with a frilled rim that looks a little to the left. 68 wide. */
function daffodil(b: Art) {
  const petal = 'M0 2C-13 -6 -15 -23 0 -35C15 -23 13 -6 0 2Z';
  const three = (from: number) => [0, 120, 240].map((turn) => put(petal, 0, 0, turn + from)).join('');
  b.flat(three(38), b.linear([[0, '#FFDF5E'], [1, '#F7B322']], 60));
  b.flat(three(-22), b.linear([[0, '#FFF6B8'], [0.5, '#FFE769'], [1, '#FFCB37']], 60));
  b.dot(2.5, 3.5, 14.5, 14, '#E08A1C', 0.55);
  b.dot(0, 0, 12, 12, '#F39322');
  const frill = Array.from({ length: 9 }, (_, i): Point => [-4 + cos((i * 40 * PI) / 180) * 10.5, 2 + sin((i * 40 * PI) / 180) * 10]);
  specks(b, frill, 8.4, '#FFA62B');
  b.dot(-4, 2, 11.4, 10.8, '#FFB63A');
  b.dot(-3.4, 2.8, 8.2, 7.6, '#D9661C');
  specks(b, [[-6, 1], [-2, 1.4], [-4, 5]], 3, '#FFE08A');
}

export default [
  scene('bg-easter', (a) => {
    const air = '#FFE9D6';
    const { leaf, forest, coral, pink, purple, yellow, turquoise, sky } = RAMPS;

    // Early morning: clear blue above, the peach of the sunrise below
    a.flat('M0 0H1600V660H0Z', a.linear([[0, '#7FC6F7'], [0.26, '#AEDCFA'], [0.5, '#DDEFF6'], [0.68, '#FFF1E0'], [0.84, '#FFDFC6'], [1, '#FFCDB2']]));
    glow(a, 656, 500, 620, 330, '#FFF3D2', 0.95);
    glow(a, 656, 500, 170, 170, '#FFE9A6', 0.9);
    a.dot(656, 498, 46, 46, a.linear([[0, '#FFFDEB'], [1, '#FFDF8E']]));
    const puff = stamp(a, 'n', cloud);
    puff('translate(900 236) scale(.6)');
    puff('translate(520 222) scale(-.4 .4)');

    // Hills far away
    land(a, [[-10, 540], [170, 506], [360, 530], [560, 548], [780, 520], [1000, 542], [1230, 500], [1430, 522], [1610, 498]], 720, [[0, '#BFD9EE'], [0.5, '#EAE3E6'], [1, '#FBE9D6']]);
    land(a, [[-10, 570], [240, 552], [480, 574], [700, 570], [930, 556], [1180, 576], [1400, 550], [1610, 564]], 740, [[0, '#C5E6CE'], [1, '#EEF4CF']], { color: '#F8FBE4', width: 7 });

    const hint = stamp(a, 'h', (b) => b.raw(`<path d="${PETALS}"/>`));
    const flower = stamp(a, 'b', (b) => blossom(b, hint));
    const tuft = stamp(a, 'g', grass);
    const leaves = stamp(a, 'l', (b) => {
      b.flat('M0 0C-2 -11 8 -21 24 -21C24 -8 14 2 0 0ZM0 0C10 -4 22 3 26 14C14 17 3 11 0 0Z', '#4DB568');
      b.flat('M0 0C-12 -4 -18 -16 -14 -30C-2 -26 5 -13 0 0ZM0 0C-2 -11 8 -21 24 -21C16 -14 8 -8 0 0Z', '#8FD873');
    });
    const wide = pompom(a, 'w', 96, 74, 15, 3, {
      full: flower,
      hint,
      at: [[-46, -30, 1.05], [-16, -46, 0.9], [-26, -12, 0.95], [38, -24, 1], [62, -2, 0.85], [2, 26, 1], [-66, 14, 0.85]],
      hints: [[12, -52, 1], [-76, -14, 1], [6, -14, 1.1], [-40, 14, 1], [44, -50, 0.9], [-20, 44, 0.9]],
      dim: [[34, 18, 1.1], [64, 30, 1], [28, 52, 1], [-52, 46, 1], [84, 4, 0.9]],
    });
    const tall = pompom(a, 't', 80, 77, 14, 8, {
      full: flower,
      hint,
      at: [[-48, -20, 1], [-14, -50, 0.85], [20, -26, 1.05], [48, 10, 0.9], [-28, 24, 0.95], [14, 46, 0.95]],
      hints: [[40, -40, 0.85], [-56, 10, 0.9], [-14, -14, 1.05], [10, 10, 1], [-34, 45, 0.85]],
      dim: [[30, 24, 1], [60, 32, 1], [42, 56, 0.9], [-10, 62, 0.9]],
    });
    const full = pompom(a, 'f', 88, 78, 15, 31, {
      full: flower,
      hint,
      at: [[-58, -22, 0.9], [24, -40, 1.05], [48, -18, 0.85], [-18, -8, 1], [-30, 34, 0.95], [58, 22, 0.9]],
      hints: [[-28, -46, 1.05], [-4, -62, 0.9], [14, -8, 1], [-62, 12, 1], [8, 26, 1.05]],
      dim: [[34, 40, 1.05], [4, 56, 1], [66, 0, 0.9], [-50, 52, 0.9]],
    });
    const plain = pompom(a, 'p', 92, 74, 12, 21);

    // Trees behind the fence
    const far = (r: Ramp, k: number) => tone(a, hazed(r, [air, k]));
    for (const [x, y, s, r] of [[474, 640, 0.52, CHERRY], [560, 634, 0.4, APPLE], [1062, 634, 0.42, CHERRY], [1146, 640, 0.56, APPLE], [378, 650, 0.6, APPLE], [1240, 648, 0.62, CHERRY]] as const) {
      a.line(`M${x} ${y}V${y - 90 * s}`, '#C9A596', 15 * s);
      plain(`translate(${x} ${round(y - 150 * s)}) scale(${s})`, far(r, 0.3));
    }
    mist(a, 632, 120, '#FFF6E6', 0.5);
    land(a, [[-10, 640], [300, 630], [560, 634], [800, 628], [1050, 634], [1320, 626], [1610, 640]], 780, [[0, '#E4F4B2'], [1, '#B4E088']], { color: '#FAFFDC', width: 8 });
    a.flat('M744 717C752 700 790 690 802 672C812 656 800 644 806 629H832C832 642 852 652 848 672C844 694 852 704 856 717Z', a.linear([[0, '#FFF8E6'], [1, '#FFEBC6']]));
    for (const [x, y, s, r] of [[60, 700, 0.9, leaf], [210, 704, 0.66, forest], [1400, 704, 0.7, forest], [1550, 700, 0.95, leaf]] as const) plain(`translate(${x} ${y}) scale(${s})`, far(r, 0.22));

    // The lawn
    const lawn = Array.from({ length: 9 }, (_, i): Point => [i * 202.5 - 10, Math.round(edge(i * 202.5 - 10) - 3)]);
    land(a, lawn, 900, [[0, '#D5F190'], [0.34, '#9ADB6D'], [1, '#43AB5B']], { color: '#F8FFC9', width: 10 }, () => {
      glow(a, 560, 752, 620, 70, '#FFFBC8', 0.7);
      glow(a, 1160, 800, 360, 50, '#F6FFBE', 0.4);
    });

    // The fence
    const picket = stamp(a, 'k', pale);
    for (const side of [-1, 1]) for (const k of [54, 24]) {
      const rail = smoothLine([82, 280, 480, 680, 830].map((x): Point => [800 + side * x, round(edge(800 + side * x) + 4 - k * near(800 + side * x))]));
      a.line(rail, '#C2B5DF', 12);
      a.line(rail, '#EFE8F6', 8);
    }
    const feet: number[] = [];
    for (const side of [-1, 1]) for (let x = 100; x < 830; x += 26.5 * near(800 + side * x)) feet.push(800 + side * x);
    for (const x of feet.sort((p, q) => p - q)) if (abs(x - 104) > 44 && abs(x - 1496) > 48) picket(`translate(${Math.round(x)} ${round(edge(x) + 5)}) scale(${round(near(x) * 10) / 10})`);

    // The path of flat stones
    const lane = [[708, 744, 856], [724, 742, 851], [741, 732, 844], [761, 715, 840], [786, 696, 844], [817, 680, 858], [857, 668, 886], [914, 660, 924]] as const;
    const [left, right] = [1, 2].map((side) => lane.map((row): Point => [row[side], row[0]]));
    a.line([left, right].map((side) => neat(smoothLine(side.slice(1)))).join(''), '#2E9E5B', 9, 0.22);
    a.flat(neat(`${smoothLine(left)}${smoothLine([...right].reverse()).replace('M', 'L')}Z`), a.linear([[0, '#F0D9A8'], [1, '#D3AE7B']]));
    const stones = flagstones(lane, 7);
    const pavement = a.def((id) => `<path id="${id}" d="${stones.join('')}"/>`);
    a.raw(`<use href="#${pavement}" fill="#B98F68" opacity=".8"/>`);
    a.group('translate(-1.5 -3)', () => {
      a.raw(`<use href="#${pavement}" fill="${a.linear([[0, '#FFF9EA'], [1, '#F6DFBD']])}"/>`);
      a.flat(stones.filter((_, i) => i % 4 === 1).join(''), '#EFC7B0', 0.42);
      a.flat(stones.filter((_, i) => i % 5 === 3).join(''), '#DDD3E4', 0.6);
    });

    // The arch, with an egg behind its post
    egg(a, 898, 702, 0.36, 14, coral, () => {
      a.flat(band(-18, -8), '#FFF3DC');
      a.line(zigzag(10), '#FFE08A', 7);
    });
    arch(a, 800, 720, hint);

    // The cherry tree on the left
    const cherryBark: Ramp = { light: '#D3A08C', base: '#9C6656', deep: '#714549', shade: '#4B2D3B' };
    const appleBark: Ramp = { light: '#DDB38A', base: '#A87450', deep: '#7A4E3E', shade: '#543334' };
    glow(a, 190, 806, 300, 30, SHADE, 0.6);
    egg(a, 246, 780, 0.6, 16, purple, () => {
      a.flat(band(-22, -12), RAMPS.pink.base);
      a.line(zigzag(6), yellow.base, 6);
      a.flat(band(24, 32), RAMPS.pink.base);
    });
    mass(a, 'M-30 806C10 792 38 770 46 728C54 680 56 600 44 530C36 484 10 430 -40 380L10 320C40 380 66 430 82 470C92 430 96 380 92 330L140 326C142 380 146 420 152 452C172 416 214 376 250 344L292 296L308 306C272 364 214 414 190 470C166 512 158 580 162 650C167 710 190 756 232 782C250 792 262 800 266 808C230 818 200 804 176 806C160 818 138 824 120 812C96 822 70 822 52 810C30 818 -10 818 -30 806Z', cherryBark, 16, () => {
      a.line('M60 560q16 7 32 3M74 604q18 7 34 2M62 650q22 8 40 3M84 700q18 6 32 1M60 736q16 6 26 2M100 520q14 5 26 1', cherryBark.light, 5, 0.6);
      a.line('M110 574q14 5 26 0M112 668q18 5 30 0M96 632q12 4 22 0', cherryBark.shade, 5, 0.35);
    });

    // The apple tree on the right, with an egg in its fork
    glow(a, 1470, 812, 300, 30, SHADE, 0.6);
    egg(a, 1425, 416, 0.5, -12, sky, () => {
      a.flat(band(-14, -4), '#FFFFFF');
      a.flat(band(8, 18), '#FFFFFF');
      specks(a, ringOf(-2, 5), 8, '#FBBF24');
    });
    mass(a, 'M1634 812C1590 796 1566 770 1558 730C1548 680 1546 600 1556 540C1562 500 1590 460 1640 420L1600 340C1570 400 1540 440 1520 478C1508 430 1500 380 1504 330L1452 330C1454 380 1450 424 1440 462C1412 404 1350 352 1318 296L1302 306C1322 366 1376 428 1400 486C1424 530 1440 590 1436 656C1432 712 1408 760 1366 788C1350 798 1340 804 1336 812C1372 822 1396 806 1424 810C1440 822 1462 828 1482 814C1506 826 1532 824 1552 812C1580 822 1610 822 1634 812Z', appleBark, 16, () => {
      a.line('M1424 470C1446 520 1462 570 1458 640M1476 440C1470 500 1484 560 1478 640M1500 520C1512 580 1496 650 1510 730M1462 690C1460 730 1446 762 1426 784', appleBark.deep, 5.5, 0.55);
      a.line('M1440 540C1452 590 1450 640 1444 690M1490 690C1492 720 1500 750 1512 772', appleBark.light, 4.5, 0.5);
    });

    // Their crowns, from the top to the lowest branches
    for (const [d, bark] of [['M430 66C500 24 604 34 690 98M516 42C546 56 566 76 574 104M606 48C634 40 656 44 672 54', cherryBark], ['M1200 44C1150 14 1096 10 1050 30M1118 16C1100 26 1088 40 1084 58', appleBark]] as const) {
      a.line(d, bark.deep, 7);
      a.group('translate(-1 -1.4)', () => a.line(d, bark.base, 4.6));
    }
    const rose: Ramp = { light: '#FFCFE2', base: '#FB9FC6', deep: '#D26AA9', shade: '#A84C93' };
    const blush: Ramp = { light: '#FFF0F5', base: '#FFCBDD', deep: '#DB8AB8', shade: '#B878AC' };
    const crown = (list: readonly (readonly [Stamp, number, number, number, Ramp?, number?])[]) => {
      let last: Ramp | undefined;
      a.raw('<g>');
      for (const [one, x, y, s, r, turn] of list) {
        if (r && r !== last) a.raw(`</g><g ${tone(a, (last = r))}>`);
        one(`translate(${x} ${y})${turn ? ` rotate(${turn})` : ''} scale(${s})`);
      }
      a.raw('</g>');
    };
    crown([
      [wide, 10, 10, 1.15, CHERRY], [full, 170, -6, 1.2, CHERRY], [tall, 320, 10, 1, CHERRY], [wide, 424, 46, 0.74, CHERRY, 8],
      [tall, 70, 106, 1.15, CHERRY], [wide, 214, 94, 1.1, CHERRY, -6], [full, 326, 112, 0.78, rose],
      [full, -10, 204, 1.1, CHERRY], [tall, 142, 204, 1.08, CHERRY, 10], [wide, 264, 196, 0.8, rose],
      [wide, 60, 300, 1, rose, 5], [full, 188, 292, 0.82, rose], [tall, 294, 270, 0.6, rose, 6],
    ]);
    crown([
      [full, 1590, 6, 1.15, APPLE], [wide, 1428, -8, 1.2, APPLE, 6], [tall, 1284, 12, 1, APPLE], [full, 1182, 44, 0.72, APPLE],
      [leaves, 1370, 30, 1.1, undefined, -30], [leaves, 1506, 24, 1.1, undefined, 10], [leaves, 1128, 58, 0.8, undefined, -70],
      [tall, 1536, 106, 1.15, APPLE, -8], [wide, 1390, 94, 1.1, APPLE], [full, 1280, 114, 0.78, APPLE],
      [leaves, 1462, 126, 1.1, undefined, -20], [leaves, 1326, 138, 0.9, undefined, -44], [leaves, 1222, 150, 0.8, undefined, -100], [leaves, 1580, 150, 1.1, undefined, 20],
      [wide, 1612, 206, 1.1, blush], [full, 1464, 202, 1.08, APPLE, 8], [tall, 1342, 198, 0.84, APPLE],
      [leaves, 1402, 240, 1, undefined, -10], [leaves, 1540, 250, 1.1, undefined, -40], [leaves, 1278, 222, 0.8, undefined, -70],
      [full, 1552, 300, 1, blush, -6], [tall, 1424, 290, 0.86, blush], [wide, 1318, 272, 0.58, blush, 4],
      [leaves, 1362, 318, 0.8, undefined, 60], [leaves, 1482, 346, 0.9, undefined, 80], [leaves, 1272, 290, 0.7, undefined, 190],
    ]);
    specks(a, [[492, 34], [536, 58], [568, 82], [588, 36], [624, 46], [656, 78], [662, 45], [1128, 9], [1096, 32], [1064, 20]], 9, '#EC6FA6');
    specks(a, [[491, 33], [535, 57], [567, 81], [587, 35], [623, 45], [655, 77], [661, 44], [1127, 8], [1095, 31], [1063, 19]], 5, '#FFB3D2');
    for (const [x, y, turn] of [[540, 34, -10], [622, 64, 70], [654, 40, 0], [574, 96, 130], [1086, 16, -120]] as const) leaves(`translate(${x} ${y}) rotate(${turn}) scale(.52)`);
    for (const [x, y, k] of [[468, 44, 1], [520, 32, 0.85], [552, 66, 0.8], [576, 106, 1], [604, 44, 0.95], [640, 64, 0.8], [674, 54, 0.9], [692, 102, 1.05], [1150, 20, 1], [1112, 10, 0.8], [1082, 60, 0.95], [1046, 32, 1]] as const) flower(`translate(${x} ${y}) rotate(${(x * 7) % 72}) scale(${k})`);

    birdhouse(a, 252, 382, 22, 0.84, 2);

    // Petals that have already come down
    const fallen = 'M-6 0C-5 -3 3 -4 6 -1C5 3 -3 3 -6 0Z';
    a.flat(([[318, 786, 10], [352, 872, -20], [530, 790, 16], [560, 842, -12], [664, 836, 20], [742, 796, -14], [762, 868, 12], [872, 812, 18], [1064, 846, 8], [1108, 792, -8], [1312, 778, 6], [512, 758, -8]] as const).map(([x, y, turn], i) => neat(put(fallen, x, y, turn, 0.8 + (y - 740) / 260 + (i % 3) * 0.1))).join(''), '#FFD0E1');

    // Pots, and the can that waters them
    glow(a, 440, 850, 110, 16, SHADE, 0.6);
    egg(a, 466, 824, 0.56, 18, pink, () => {
      a.flat(band(-20, -12), '#FFFFFF');
      a.line(zigzag(2, 6), '#FFFFFF', 5);
      a.flat(band(20, 28), '#FFFFFF');
    });
    pansies(a, 424, 782, 0.86);
    pot(a, 424, 850, 0.96, CLAY);
    wateringCan(a, 1216, 852, 0.86, { light: '#D6EBFF', base: '#7FB4F2', deep: '#4C7FD3', shade: '#2F56A3' }, () => egg(a, -2, -74, 0.6, -8, turquoise, () => specks(a, [...ringOf(-26, 3), ...ringOf(-8, 4), ...ringOf(10, 5)], 9, '#FFFFFF')));

    // Grass at the feet of things
    egg(a, 640, 724, 0.38, -10, leaf, () => specks(a, [...ringOf(-20, 3), ...ringOf(0, 4), ...ringOf(20, 4)], 9, '#FFF3B0'));
    for (const [x, y, k] of [[624, 746, 0.6], [656, 747, 0.7], [716, 732, 0.6], [736, 736, 0.45], [880, 732, 0.6], [905, 727, 0.66], [222, 812, 0.7], [250, 818, 0.8], [282, 812, 0.6], [1346, 818, 0.8], [1316, 824, 0.6], [1372, 826, 0.6], [342, 906, 0.9], [500, 908, 0.8], [1140, 908, 0.9], [1290, 906, 0.8]] as const) tuft(`translate(${x} ${y}) scale(${k})`);

    // Spring flowers along the lower edge
    const stalk = stamp(a, 's', (b) => {
      b.flat('M1 0C5 -30 21 -54 41 -70C37 -44 18 -14 5 0Z', b.linear([[0, STALK.base], [1, STALK.deep]]));
      b.tube('M0 0C-3 -40 0 -70 3 -100', 7, STALK, { gloss: false });
      b.flat('M-2 0C-10 -26 -31 -52 -38 -86C-20 -74 1 -42 4 0Z', b.linear([[0, STALK.light], [0.5, STALK.base], [1, STALK.deep]]));
      b.line('M-1 -8C-10 -32 -22 -52 -31 -72', STALK.deep, 2, 0.5);
    });
    const straps = stamp(a, 'r', (b) => {
      b.flat('M0 0C3 -36 10 -66 24 -90C25 -62 16 -26 7 0Z', b.linear([[0, '#6CC58A'], [1, '#278C64']]));
      b.tube('M0 0C-3 -40 -1 -76 2 -100', 6.4, STALK, { gloss: false });
      b.flat('M-5 0C-8 -34 -16 -62 -30 -84C-15 -74 0 -38 3 0Z', b.linear([[0, '#B4EBA0'], [0.5, '#5DBE7B'], [1, '#2A9166']]));
    });
    const cups = [coral, pink].map((r, i) => stamp(a, `c${i}`, (b) => tulip(b, r)));
    const star = stamp(a, 'd', daffodil);
    const grow = (kind: 'tulip' | 'daffodil', x: number, y: number, k: number, turn = 0, color = 0) => {
      const at = `translate(${x} ${y}) rotate(${turn}) scale(${k})`;
      if (kind === 'tulip') {
        stalk(at);
        cups[color](`${at} translate(3 -96)`);
      } else {
        straps(at);
        star(`${at} translate(2 -104) rotate(${-turn})`);
      }
    };
    for (const [x, y, k, turn, color] of [[20, 912, 1.5, -4, 0], [82, 914, 1.3, 2, 1], [140, 916, 1.42, 3, 0]] as const) grow('tulip', x, y, k, turn, color);
    for (const [x, y, k, turn] of [[52, 922, 1.05, -6], [114, 924, 0.9, 0], [208, 922, 0.86, 4]] as const) grow('daffodil', x, y, k, turn);
    for (const [x, y, k, turn] of [[1440, 914, 1.3, -4], [1500, 914, 1.5, 0], [1560, 914, 1.35, 4]] as const) grow('daffodil', x, y, k, turn);
    egg(a, 1376, 866, 0.62, -14, yellow, () => {
      a.flat(band(-20, -8), coral.base);
      a.flat(band(8, 20), coral.base);
      specks(a, ringOf(0, 5), 7, '#FFFFFF');
    });
    for (const [x, y, k, turn, color] of [[1470, 922, 1, -3, 1], [1530, 924, 1.1, 2, 0], [1590, 922, 1.2, 6, 1]] as const) grow('tulip', x, y, k, turn, color);
    grow('daffodil', 1350, 926, 0.84, -6);
    tuft('translate(1384 908) scale(1.1)');
    grow('daffodil', 622, 926, 0.72, -5);
    grow('daffodil', 584, 930, 0.62, -9);
    grow('tulip', 968, 926, 0.72, 5, 1);
    grow('tulip', 1004, 930, 0.62, 9, 0);

    // Petals on the breeze
    const adrift = 'M0 0C-5 -7 -3 -14 3 -15C9 -12 7 -4 0 0Z';
    a.flat(([[478, 318, 20], [516, 282, 118], [452, 404, 74], [540, 356, 250], [604, 306, 60], [574, 436, 150], [642, 372, 310], [712, 318, 30], [418, 486, 340], [506, 486, 40], [866, 366, 290], [1012, 404, 20], [1084, 300, 240], [1096, 452, 100]] as const).map(([x, y, turn], i) => neat(put(adrift, x, y, turn, 1.25 - (i % 5) * 0.1))).join(''), '#FFA9CB', 0.9);
  }),
];
