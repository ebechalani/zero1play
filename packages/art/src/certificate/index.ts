/**
 * The frame of the certificate that children take home: A4, landscape.
 *
 * A string of Zeros and Ones runs around the page. The middle stays empty for the text and the
 * lower left corner stays empty for ZERO and ONE, who stand on the lower edge of the frame.
 * Every shape has a dark side, so the frame keeps its form on a black-and-white printer, and
 * nothing lies closer than 5 mm to the edge of the paper, where many printers cannot reach.
 */
import { draw, mix, RAMPS, roundRect, star, type Art, type Ramp } from '../kit.ts';

export type CertificateVariant = 'gold' | 'blue' | 'green';

interface Look {
  /** The frame, its Zeros and its leaves. */
  main: Ramp;
  /** The Ones on the string. */
  one: Ramp;
  /** The pale band under the string. */
  band: string;
  /** The seal: its ring, its enamel and its ribbon. */
  seal: Ramp;
}

const GOLD: Ramp = { light: '#FFF0B0', base: '#FFC936', deep: '#E98B1A', shade: '#A5530A' };
const GREEN: Ramp = { light: '#A8E29A', base: '#36AE63', deep: '#1C7C55', shade: '#125650' };

const LOOKS: Record<CertificateVariant, Look> = {
  gold: { main: GOLD, one: RAMPS.red, band: '#FFF1CC', seal: RAMPS.red },
  blue: { main: RAMPS.blue, one: GOLD, band: '#E2ECFF', seal: RAMPS.blue },
  green: { main: GREEN, one: RAMPS.orange, band: '#E0F5DF', seal: GREEN },
};

const [WIDTH, HEIGHT] = [1188, 840];
/** From the edge of the paper: the middle of the outer line, the string, and the tips of the lace. */
const [LINE, STRING, LACE] = [24, 41, 58];
/** The middle and the radius of the Zero in every corner. */
const [CORNER, KNOB] = [53, 33];

type Point = [x: number, y: number];
const n = (value: number) => Math.round(value * 10) / 10;
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const around = (x: number, y: number, r: number, degrees: number) => `${n(x + r * Math.cos(rad(degrees)))} ${n(y + r * Math.sin(rad(degrees)))}`;

/** Moves a path made of absolute M, L, C, Q and Z commands. Its points move, so the light still falls from the upper left. */
function put(d: string, x: number, y: number, angle = 0, scale = 1): string {
  const [cos, sin] = [Math.cos(rad(angle)) * scale, Math.sin(rad(angle)) * scale];
  return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, px, py) => `${n(x + px * cos - py * sin)} ${n(y + px * sin + py * cos)}`);
}

/** A line with volume, like a cord of vinyl. */
function cord(a: Art, d: string, width: number, paint: Ramp) {
  const stroke = (color: string, w: number, shift: number) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(w)}" stroke-linejoin="round"${shift ? ` transform="translate(${n(-shift)} ${n(-shift * 1.2)})"` : ''}/>`;
  a.raw(stroke(paint.shade, width, 0) + stroke(paint.base, width * 0.62, width * 0.08) + stroke(paint.light, width * 0.2, width * 0.18));
}

/* ---------- the string of Zeros and Ones ---------- */

/** One bead of each kind, stored once and used all around the page. */
function beads(a: Art, { main, one }: Look): [zero: string, one: string] {
  const hoop = (paint: string, width: number, shift: number) => `<ellipse cx="${-shift}" cy="${n(-shift * 1.2)}" rx="7" ry="9" fill="none" stroke="${paint}" stroke-width="${width}"/>`;
  const bar = (paint: string, w: number, h: number, shift: number) => `<rect x="${n(-w / 2 - shift)}" y="${n(-h / 2 - shift * 1.2)}" width="${w}" height="${h}" rx="${n(w / 2)}" fill="${paint}"/>`;
  return [
    a.def((id) => `<g id="${id}">${hoop(main.shade, 7, 0)}${hoop(main.deep, 5.6, 0.4)}${hoop(main.base, 4.4, 0.7)}<path d="M-8 -3.5A7 9 0 0 1 -3.3 -9.3" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".85"/></g>`),
    a.def((id) => `<g id="${id}">${bar(one.shade, 10, 25, 0)}${bar(one.deep, 8.6, 23.6, 0.2)}${bar(one.base, 6.8, 21.6, 0.8)}<path d="M-2.2 -7.5V-1.5" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/></g>`),
  ];
}

/** Beads between two points, evenly spaced. A strand starts and ends with a Zero. */
function strand(a: Art, bead: [string, string], [x0, y0]: Point, [x1, y1]: Point) {
  const gaps = 2 * Math.round(Math.hypot(x1 - x0, y1 - y0) / 54);
  for (let i = 0; i <= gaps; i++) a.raw(`<use href="#${bead[i % 2]}" x="${n(x0 + ((x1 - x0) * i) / gaps)}" y="${n(y0 + ((y1 - y0) * i) / gaps)}"/>`);
}

/* ---------- ornaments ---------- */

const LEAF = 'M0 0C4 -8 16 -10 28 -2.5C30 -1 30 1 28 2.5C16 10 4 8 0 0Z';
const LEAF_LOW = 'M0 0C10 0.5 20 0.5 29.5 0C29.5 1 29 2 28 2.5C16 10 4 8 0 0Z';

/** A branch of laurel that grows from (x, y) in one direction. */
function branch(a: Art, x: number, y: number, turn: number, pairs: number, paint: Ramp) {
  const [cos, sin] = [Math.cos(rad(turn)), Math.sin(rad(turn))];
  const leaves: [along: number, lean: number, size: number][] = [];
  for (let i = 0; i < pairs; i++) for (const side of [-1, 1]) leaves.push([i * 22, side * 36, 0.96 - i * 0.06]);
  leaves.push([pairs * 22 - 2, 0, 0.86 - pairs * 0.03]);
  const all = (shape: string) => leaves.map(([along, lean, size]) => put(shape, x + along * cos, y + along * sin, turn + lean, size)).join('');
  const id = a.def((key) => `<path id="${key}" d="${all(LEAF)}"/>`);
  a.line(`M${n(x)} ${n(y)}L${n(x + pairs * 22 * cos)} ${n(y + pairs * 22 * sin)}`, paint.shade, 3);
  a.raw(`<use href="#${id}" x=".9" y="1.3" fill="${paint.shade}" stroke="${paint.shade}" stroke-width=".8"/><use href="#${id}" fill="${mix(paint.base, paint.light, 0.12)}"/>`);
  a.flat(all(LEAF_LOW), paint.deep);
}

/** A golden star with a dark side. */
function jewel(a: Art, x: number, y: number, r: number, turn = -90) {
  const outline = star(x, y, r, r * 0.52, 5, turn, 0.32);
  a.group(`translate(${n(r * 0.05 + 0.6)} ${n(r * 0.08 + 0.8)})`, () => a.raw(`<path d="${outline}" fill="${GOLD.shade}" stroke="${GOLD.shade}" stroke-width="${n(1 + r * 0.05)}"/>`));
  a.solid(outline, GOLD, { shade: 0.09 });
  a.shine(x - r * 0.24, y - r * 0.3, r * 0.08, r * 0.2, 24, 0.9);
}

/** The Zero in a corner, with a star inside and two branches along the edges. */
function corner(a: Art, x: number, y: number, look: Look) {
  const [right, down] = [x < WIDTH / 2 ? 1 : -1, y < HEIGHT / 2 ? 1 : -1];
  branch(a, x + right * 40, down > 0 ? STRING : HEIGHT - STRING, right > 0 ? 0 : 180, 3, look.main);
  branch(a, right > 0 ? STRING : WIDTH - STRING, y + down * 40, down * 90, 3, look.main);
  a.dot(x + 1, y + 1.6, KNOB + 0.8, KNOB + 0.8, look.main.shade);
  a.dot(x, y, KNOB - 5, KNOB - 5, look.main.shade);
  a.dot(x + 0.6, y + 1.2, KNOB - 12.6, KNOB - 13, '#FFFDF6');
  a.ring(x, y, KNOB, KNOB, 11.5, look.main);
  jewel(a, x, y + 1, 16);
}

/** The seal: a rosette of gold around a Zero, on two ends of ribbon. */
function seal(a: Art, x: number, y: number, { seal: paint }: Look) {
  for (const side of [-1, 1]) {
    const p = (dx: number, dy: number) => `${x + side * dx} ${y + dy}`;
    const tail = `M${p(2, 40)}L${p(50, 30)}L${p(71, 82)}L${p(49, 77)}L${p(35, 91)}Z`;
    a.solid(tail, side > 0 ? { ...paint, base: paint.deep, deep: paint.shade } : paint, { shade: 0.1, inside: () => a.line(`M${p(38, 34)}L${p(61, 94)}`, '#FFFFFF', 5, 0.75) });
  }
  const teeth = 26;
  const r = n(69 * Math.sin(Math.PI / teeth) * 1.05);
  const rosette = `M${around(x, y, 69, 0)}${Array.from({ length: teeth }, (_, i) => `A${r} ${r} 0 0 1 ${around(x, y, 69, ((i + 1) * 360) / teeth)}`).join('')}Z`;
  const id = a.def((key) => `<path id="${key}" d="${rosette}"/>`);
  for (const step of [5, 4, 3, 2, 1]) a.raw(`<use href="#${id}" x="${n(step * 0.7)}" y="${n(step * 1.1)}" fill="${GOLD.shade}"/>`);
  a.solid(rosette, GOLD, { shade: 0.03 });
  a.raw(`<use href="#${id}" fill="none" stroke="${GOLD.shade}" stroke-width="1.2" opacity=".7"/>`);
  a.dot(x + 3, y + 4, 56, 56, GOLD.shade, 0.6);
  // The enamel inside the Zero, with engraved rays.
  a.dot(x, y, 46, 46, paint.shade);
  a.dot(x + 1.5, y + 2.5, 42, 42, a.radial([[0, mix(paint.base, paint.light, 0.35)], [0.6, paint.base], [1, paint.deep]], 0.55, 0.6, 0.6));
  a.flat(Array.from({ length: 16 }, (_, i) => `M${x} ${y}L${around(x, y, 43, i * 22.5 - 5)}L${around(x, y, 43, i * 22.5 + 5)}Z`).join(''), '#FFFFFF', 0.16);
  a.ring(x, y, 55, 55, 15, { ...paint, base: mix(paint.base, paint.light, 0.12) });
  a.raw(`<circle cx="${x}" cy="${y}" r="40.5" fill="none" stroke="${GOLD.base}" stroke-width="2.5"/>`);
  a.line(`M${around(x, y, 49, 200)}A49 49 0 0 1 ${around(x, y, 49, 238)}`, '#FFFFFF', 4.5, 0.9);
  a.line(`M${around(x, y, 49, 249)}A49 49 0 0 1 ${around(x, y, 49, 250)}`, '#FFFFFF', 4.5, 0.8);
  jewel(a, x, y + 2, 32);
}

/** Zeros, Ones and stars that fall along both sides of the text: [kind, x, y, size, turn]. */
const CONFETTI: [kind: 0 | 1 | 2, x: number, y: number, size: number, turn: number][] = [
  [0, 122, 98, 8, 0], [1, 168, 92, 17, 34], [2, 216, 108, 8, -80], [0, 268, 92, 6.5, 0], [1, 322, 108, 15, -28], [2, 378, 92, 6.5, -100], [1, 436, 104, 13, 40],
  [2, 98, 150, 9, -104], [1, 146, 142, 16, -38], [0, 112, 208, 7, 0], [1, 92, 268, 15, 24], [2, 142, 252, 7, -76], [0, 88, 334, 5.5, 0], [1, 126, 322, 13, -30], [2, 104, 402, 6, -96], [1, 86, 462, 11, 32],
];

function confetti(a: Art, { main, one }: Look) {
  const paints = [main, GOLD === main ? { ...GOLD, base: mix(GOLD.base, GOLD.deep, 0.4) } : GOLD, one];
  CONFETTI.forEach(([kind, x, y, size, turn], i) => {
    for (const side of [0, 1]) {
      // The other side is no mirror: it falls a little lower and turns the other way.
      const [cx, cy, paint] = [side ? WIDTH - x + (i % 3) * 5 - 5 : x, y + side * ((i * 7) % 11), paints[(i + side) % 3]];
      if (kind === 0) a.raw(`<ellipse cx="${cx}" cy="${cy}" rx="${n(size * 0.72)}" ry="${n(size * 0.9)}" fill="none" stroke="${paint.deep}" stroke-width="${n(size * 0.62)}"/><ellipse cx="${n(cx - 0.4)}" cy="${n(cy - 0.5)}" rx="${n(size * 0.72)}" ry="${n(size * 0.9)}" fill="none" stroke="${paint.base}" stroke-width="${n(size * 0.42)}"/>`);
      else if (kind === 1) {
        const r = rad(side ? -turn : turn);
        const bar = `M${n(cx - (size / 2) * Math.sin(r))} ${n(cy + (size / 2) * Math.cos(r))}L${n(cx + (size / 2) * Math.sin(r))} ${n(cy - (size / 2) * Math.cos(r))}`;
        a.line(bar, paint.deep, size * 0.44).group('translate(-.4 -.5)', () => a.line(bar, paint.base, size * 0.3));
      } else {
        const shape = star(cx, cy, size, size * 0.52, 5, side ? -180 - turn : turn, 0.32);
        a.raw(`<path d="${shape}" fill="${GOLD.base}" stroke="${GOLD.shade}" stroke-width="1.2" stroke-linejoin="round"/>`);
      }
    }
  });
}

/* ---------- the frame ---------- */

/** The inner edge of the band: a lace of half circles that makes room for the Zeros in the corners. */
function lace(): string {
  const [bite, foot] = [KNOB + 4, LACE - 8];
  const reach = CORNER + Math.sqrt(bite * bite - (foot - CORNER) ** 2);
  const [far, low] = [WIDTH - reach, HEIGHT - reach];
  const row = ([x0, y0]: Point, [x1, y1]: Point) => {
    const count = Math.round(Math.hypot(x1 - x0, y1 - y0) / 21);
    const r = Math.hypot(x1 - x0, y1 - y0) / count / 2;
    return Array.from({ length: count }, (_, i) => `A${n(r)} 8 ${x0 === x1 ? 90 : 0} 0 0 ${n(x0 + ((x1 - x0) * (i + 1)) / count)} ${n(y0 + ((y1 - y0) * (i + 1)) / count)}`).join('');
  };
  const turn = (x: number, y: number) => `A${bite} ${bite} 0 0 0 ${n(x)} ${n(y)}`;
  return `M${n(reach)} ${foot}${row([reach, foot], [far, foot])}${turn(WIDTH - foot, reach)}${row([WIDTH - foot, reach], [WIDTH - foot, low])}${turn(far, HEIGHT - foot)}${row([far, HEIGHT - foot], [reach, HEIGHT - foot])}${turn(foot, low)}${row([foot, low], [foot, reach])}${turn(reach, foot)}Z`;
}

const made = new Map<CertificateVariant, string>();

/** A landscape A4 page, 1188 by 840, with nothing in the middle. */
export function certificateSvg(variant: CertificateVariant): string {
  let svg = made.get(variant);
  if (!svg) made.set(variant, (svg = page(variant)));
  return svg;
}

function page(variant: CertificateVariant): string {
  const look = LOOKS[variant];
  const { main } = look;
  const frame = (inset: number, r: number) => roundRect(inset, inset, WIDTH - 2 * inset, HEIGHT - 2 * inset, r);
  return draw(
    `certificate-${variant}`,
    (a) => {
      a.flat(`M0 0H${WIDTH}V${HEIGHT}H0Z`, a.radial([[0, '#FFFFFF'], [0.55, '#FFFEFA'], [1, '#FFF8EA']], 0.5, 0.5, 0.72));
      const edge = lace();
      a.raw(`<path fill-rule="evenodd" d="${frame(LINE, 30)}${edge}" fill="${look.band}"/>`);
      a.raw(`<path d="${edge}" fill="none" stroke="${main.deep}" stroke-width="2.2" stroke-linejoin="round"/>`);
      cord(a, frame(LINE, 30), 8, main);
      a.raw(`<path d="${frame(STRING, 14)}" fill="none" stroke="${main.deep}" stroke-width="2"/>`);
      const bead = beads(a, look);
      const [middle, right, bottom, arm] = [WIDTH / 2, WIDTH - STRING, HEIGHT - STRING, 204];
      strand(a, bead, [arm, STRING], [middle - 190, STRING]);
      strand(a, bead, [middle + 190, STRING], [WIDTH - arm, STRING]);
      strand(a, bead, [arm, bottom], [WIDTH - arm, bottom]);
      strand(a, bead, [STRING, arm], [STRING, HEIGHT - arm]);
      strand(a, bead, [right, arm], [right, HEIGHT - arm]);
      for (const x of [CORNER, WIDTH - CORNER]) for (const y of [CORNER, HEIGHT - CORNER]) corner(a, x, y, look);
      // Three stars at the top.
      for (const side of [-1, 1]) {
        branch(a, middle + side * 78, STRING, side > 0 ? 0 : 180, 3, main);
        jewel(a, middle + side * 52, 66, 19, -90 + side * 14);
      }
      jewel(a, middle, 58, 37);
      confetti(a, look);
      seal(a, 1008, 688, look);
    },
    WIDTH,
    HEIGHT,
  );
}
