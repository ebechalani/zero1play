/**
 * Backgrounds of the first six worlds. Each one is 1600 by 900 with four depth
 * layers, a calm centre and a level ground at about 88 % of the height.
 */
import { background } from '../define.ts';
import { blob, mix, polygon, RAMPS, roundRect, star, type Art, type Paint, type Ramp } from '../../../art/src/kit.ts';
import { bush, hazed, palm, smoothLine } from '../../../art/src/scenery.ts';

type Point = [number, number];
type Haze = [string, number];
type Stops = [number, string, number?][];

const round = (value: number) => Math.round(value * 10) / 10;

/** Whole numbers are precise enough for big shapes and keep the files small. */
const neat = (d: string) => d.replace(/-?\d+\.\d+/g, (value) => String(Math.round(Number(value))));

/** The same "random" numbers on every build. */
function dice(seed: number) {
  let state = seed;
  return (from: number, to: number) => {
    state = (state * 16807) % 2147483647;
    return Math.round(from + (state / 2147483647) * (to - from));
  };
}

/* ---------- light and air ---------- */

/** A soft light or a soft shade that fades out evenly, without a visible edge. */
function glow(a: Art, x: number, y: number, rx: number, ry: number, color: string, opacity: number) {
  a.dot(x, y, rx, ry, a.radial([[0, color, opacity], [0.3, color, opacity * 0.7], [0.65, color, opacity * 0.2], [1, color, 0]]));
}

/** Many tiny round dots in one path: grains of sand, pollen, far flowers, stars. */
function specks(a: Art, points: Point[], size: number, color: string, opacity = 1) {
  a.line(points.map(([x, y]) => `M${x} ${y}h.1`).join(''), color, size, opacity);
}

const CLOUD = 'M-150 0C-196 0 -198 -56 -152 -58C-156 -98 -104 -116 -80 -90C-70 -146 14 -152 30 -100C58 -126 108 -106 102 -64C150 -72 172 0 118 0Z';

/** Clouds with many round heads and a flat base. (x, y) is the middle of the base. */
function cumulus(a: Art, x: number, y: number, s: number, haze?: Haze, flip = false) {
  const r = hazed('snow', haze);
  const heads = a.radial([[0, '#FFFFFF', 0.9], [0.5, '#FFFFFF', 0.45], [1, '#FFFFFF', 0]], 0.44, 0.4, 0.56);
  a.group(`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`, () => {
    a.solid(CLOUD, { ...r, light: r.base }, {
      shade: 0.12,
      light: [flip ? 0.5 : -0.5, -1.2],
      inside: () => {
        for (const [hx, hy, hr] of [[-146, -20, 44], [72, -68, 46], [-112, -60, 48], [-22, -80, 62], [124, -22, 44]] as const) a.dot(hx, hy, hr, hr, heads);
      },
    });
  });
}

/** A pale cloud bank far away. It melts into the horizon at its foot. */
function cloudBank(a: Art, x: number, y: number, s: number, top: string, foot: string) {
  a.group(`translate(${x} ${y}) scale(${s} ${Math.abs(s)})`, () => a.flat(CLOUD, a.linear([[0, top], [1, foot]])));
}

/* ---------- ground and stone ---------- */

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

/** The closed shape between two lines that run from left to right. */
function between(top: Point[], bottom: Point[]): string {
  return neat(`${smoothLine(top)}${smoothLine([...bottom].reverse()).replace('M', 'L')}Z`);
}

/** A rounded rectangle drawn backwards, to cut a hole into another path. */
function hole(x: number, y: number, w: number, h: number, r: number): string {
  return `M${x + r} ${y}a${r} ${r} 0 0 0 ${-r} ${r}v${h - 2 * r}a${r} ${r} 0 0 0 ${r} ${r}h${w - 2 * r}a${r} ${r} 0 0 0 ${r} ${-r}v${2 * r - h}a${r} ${r} 0 0 0 ${-r} ${-r}Z`;
}

/**
 * A light version of `solid` for small round shapes: the lit part is the shape
 * itself, shrunk towards a point inside it, on the side of the sun.
 */
function lump(a: Art, d: string, [x, y]: Point, paint: Paint, scale = 0.91) {
  const r = hazed(paint);
  a.flat(d, r.deep);
  a.raw(`<path d="${d}" fill="${a.volume(r)}" transform="translate(${round(x * (1 - scale))} ${round(y * (1 - scale))}) scale(${scale})"/>`);
}

/** A small ball for berries, beads and pebbles. */
function bead(a: Art, x: number, y: number, rx: number, ry: number, paint: Paint, haze?: Haze) {
  const r = hazed(paint, haze);
  a.dot(x, y, rx, ry, r.deep);
  a.dot(x - rx * 0.06, y - ry * 0.08, rx * 0.9, ry * 0.9, a.volume(r));
}

/** A boulder with a flat foot. (x, y) is the middle of the foot. */
function boulder(a: Art, x: number, y: number, w: number, h: number, paint: Paint, lean = 0) {
  const at = (px: number, py: number): Point => [x + px * w, y - py * h];
  lump(a, neat(blob([at(-0.5, 0.06), at(-0.47, 0.55), at(-0.22 + lean, 0.98), at(0.18 + lean, 0.94), at(0.46, 0.52), at(0.5, 0.05), at(0, -0.08)], 0.8)), [x - w * 0.3, y - h * 0.8], paint, 0.9);
  a.shine(x + w * (lean * 0.6 - 0.19), y - h * 0.74, w * 0.1, h * 0.07, -22, 0.5);
}

/** Tufts of grass in one path. Points are `[x, y, size]`. */
function tufts(a: Art, points: readonly (readonly [number, number, number])[], color: string, opacity = 1) {
  const n = (value: number) => String(round(value));
  const d = points.map(([x, y, s]) =>
    `M${n(x - 9 * s)} ${y}c0 ${n(-8 * s)} ${n(-4 * s)} ${n(-14 * s)} ${n(-11 * s)} ${n(-18 * s)}c${n(9 * s)} 0 ${n(16 * s)} ${n(8 * s)} ${n(17 * s)} ${n(18 * s)}Z` +
    `M${n(x - 4 * s)} ${y}c0 ${n(-12 * s)} ${n(s)} ${n(-21 * s)} ${n(5 * s)} ${n(-30 * s)}c${n(4 * s)} ${n(9 * s)} ${n(5 * s)} ${n(19 * s)} ${n(4 * s)} ${n(30 * s)}Z` +
    `M${n(x + 4 * s)} ${y}c0 ${n(-9 * s)} ${n(6 * s)} ${n(-17 * s)} ${n(15 * s)} ${n(-21 * s)}c${n(-4 * s)} ${n(6 * s)} ${n(-6 * s)} ${n(14 * s)} ${n(-6 * s)} ${n(21 * s)}Z`);
  a.flat(d.join(''), color, opacity);
}

interface Bloom { petal: string; shade: string; heart: string; stem?: string; leaf?: string }

/** A bunch of flowers with round petals, all of one size. Points are `[x, y, height]`. */
function flowers(a: Art, points: readonly (readonly [number, number, number])[], size: number, { petal, shade, heart, stem = '#2E9E5B', leaf = '#5CC45A' }: Bloom) {
  const n = (value: number) => String(round(value * size));
  a.line(points.map(([x, y, h]) => `M${x} ${y}q${n(-3)} ${round(-h * 0.5)} 0 ${-h}`).join(''), stem, 5 * size);
  a.flat(points.map(([x, y, h], i) => {
    const side = i % 2 === 0 ? 1 : -1;
    return `M${x} ${round(y - h * 0.24)}c${n(6 * side)} ${n(-15)} ${n(18 * side)} ${n(-16)} ${n(24 * side)} ${n(-14)}c${n(-3 * side)} ${n(12)} ${n(-14 * side)} ${n(18)} ${n(-24 * side)} ${n(14)}Z`;
  }).join(''), leaf);
  const ring = (dx: number, dy: number) => points.flatMap(([x, y, h]) => [0, 1, 2, 3, 4].map((i): Point => [round(x + (Math.sin(i * 1.2566) * 10.5 + dx) * size), round(y - h - (Math.cos(i * 1.2566) * 10.5 - dy) * size)]));
  specks(a, ring(1.3, 1.8), 16.5 * size, shade);
  specks(a, ring(0, 0), 16 * size, petal);
  specks(a, points.map(([x, y, h]): Point => [x, y - h]), 13 * size, heart);
}

/* ---------- Computer Island ---------- */

/** One palm leaf: a smooth upper half in the light and a fringed lower half in the shade. */
function frond(a: Art, x: number, y: number, angle: number, length: number, sag: number, width: number, r: Ramp) {
  const rad = (angle * Math.PI) / 180;
  const [dx, dy] = [Math.cos(rad) * length, Math.sin(rad) * length];
  const end: Point = [x + dx, y + dy + sag];
  const bend: Point = [x + dx * 0.55, y + dy * 0.55 - sag * 0.45];
  const up = dx >= 0 ? 1 : -1;
  /** A point beside the middle rib. Positive `offset` is the upper side. */
  const beside = (t: number, offset: number): string => {
    const px = (1 - t) ** 2 * x + 2 * (1 - t) * t * bend[0] + t * t * end[0];
    const py = (1 - t) ** 2 * y + 2 * (1 - t) * t * bend[1] + t * t * end[1];
    const tx = (1 - t) * (bend[0] - x) + t * (end[0] - bend[0]);
    const ty = (1 - t) * (bend[1] - y) + t * (end[1] - bend[1]);
    const size = Math.hypot(tx, ty) || 1;
    return `${Math.round(px + (ty / size) * up * offset)} ${Math.round(py - (tx / size) * up * offset)}`;
  };
  const [from, middle, to] = [[x, y], bend, end].map(([px, py]) => `${Math.round(px)} ${Math.round(py)}`);
  const leaves = 6;
  let fringe = '';
  for (let i = leaves; i > 0; i--) {
    const tip = i / leaves;
    const reach = width * 1.3 * Math.sin(Math.PI * (0.14 + 0.8 * tip)) ** 0.8;
    fringe += `Q${beside(tip - 0.02, -reach * 0.72)} ${beside(tip - 0.05, -reach)}Q${beside(tip - 0.13, -reach * 0.66)} ${beside(tip - 0.15, -reach * 0.2)}`;
  }
  a.flat(`M${from}Q${middle} ${to}${fringe}Z`, a.linear([[0, mix(r.base, r.deep, 0.55)], [1, r.deep]]));
  a.flat(`M${from}C${beside(0.2, width * 0.9)} ${beside(0.66, width * 1.1)} ${to}Q${middle} ${from}Z`, a.linear([[0, r.light], [0.6, r.base], [1, r.base]], 60));
}

/** A ribbed cable. Breaks in the light line make the ribs. */
function cable(a: Art, d: string, width: number, paint: Paint, rib = width * 0.62) {
  const r = hazed(paint);
  const stroke = (color: string, w: number, extra: string) => a.raw(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${round(w)}" ${extra}/>`);
  stroke(r.deep, width, 'stroke-linecap="round"');
  stroke(r.base, width * 0.78, `stroke-linecap="round" transform="translate(${round(-width * 0.09)} ${round(-width * 0.06)})"`);
  stroke(r.deep, width, `stroke-dasharray="${round(rib * 0.16)} ${round(rib * 0.84)}" opacity=".55"`);
  stroke(r.light, width * 0.24, `stroke-dasharray="${round(rib * 0.6)} ${round(rib * 0.4)}" stroke-dashoffset="${round(-rib * 0.28)}" transform="translate(${round(-width * 0.2)} ${round(-width * 0.08)})" opacity=".85"`);
}

/** A palm whose trunk is a thick ribbed cable. (x, y) is the foot, (tx, ty) the top. */
function cablePalm(a: Art, [x, y]: Point, [tx, ty]: Point, size: number, trunk: Paint, leaf: Ramp) {
  const back = { ...leaf, light: leaf.base, base: mix(leaf.base, leaf.deep, 0.5) };
  for (const [angle, length, sag] of [[-150, 0.9, 0.42], [-112, 0.74, 0.16], [-66, 0.76, 0.14], [-24, 0.92, 0.42]] as const) frond(a, tx, ty, angle, length * size, sag * size, size * 0.15, back);
  cable(a, `M${x} ${y}C${round(x + (tx - x) * 0.06)} ${round(y - (y - ty) * 0.4)} ${round(x + (tx - x) * 0.4)} ${round(y - (y - ty) * 0.75)} ${tx} ${ty}`, size * 0.15, trunk);
  for (const [angle, length, sag] of [[-176, 0.96, 0.6], [-4, 0.98, 0.6], [-132, 0.92, 0.34], [-46, 0.94, 0.34], [-90, 0.62, 0.02]] as const) frond(a, tx, ty, angle, length * size, sag * size, size * 0.16, leaf);
  for (const [dx, dy] of [[-0.075, 0.06], [0.085, 0.07], [0.005, 0.1]] as const) {
    bead(a, tx + dx * size, ty + dy * size, size * 0.062, size * 0.062, 'bark');
    a.shine(tx + (dx - 0.022) * size, ty + (dy - 0.026) * size, size * 0.016, size * 0.01);
  }
}

/** A key of a giant keyboard, lying in the sand like a stepping stone. (x, y) is the middle of its front edge. */
function keycap(a: Art, x: number, y: number, w: number, paint: Ramp, turn?: number) {
  const [half, tall, side] = [w / 2, w * 0.36, w * 0.14];
  a.shadow(x + w * 0.1, y - w * 0.02, half * 1.35, w * 0.2, 0.34, '#B0683A');
  a.solid(roundRect(x - half, y - tall - side, w, tall + side, w * 0.15), { ...paint, light: mix(paint.base, paint.deep, 0.25), base: mix(paint.base, paint.deep, 0.5) }, { shade: 0.08 });
  const face = a.linear([[0, paint.light], [1, paint.base]], 65);
  a.flat(roundRect(x - half * 0.93, y - tall - side, w * 0.93, tall, w * 0.13), face);
  // The hollow of the key has the same light, turned around
  a.group(`rotate(180 ${x} ${round(y - side - tall * 0.52)})`, () => a.flat(roundRect(x - half * 0.74, y - tall - side + tall * 0.13, w * 0.74, tall * 0.7, w * 0.11), face, 0.8));
  a.flat(`M${round(x - half * 1.12)} ${round(y + w * 0.03)}q${round(w * 0.16)} ${round(-w * 0.09)} ${round(w * 0.36)} ${round(-w * 0.03)}t${round(w * 0.42)} ${round(-w * 0.01)}t${round(w * 0.36)} ${round(w * 0.02)}q${round(-w * 0.5)} ${round(w * 0.1)} ${round(-w * 1.14)} ${round(w * 0.02)}Z`, '#FFDFAB');
  if (turn !== undefined) {
    a.group(`translate(${x} ${round(y - side - tall * 0.52)}) scale(${round(w * 10) / 1000} ${round(w * 5) / 1000}) rotate(${turn})`, () => a.line('M-13 9L0 -11L13 9', paint.deep, 10, 0.85));
  }
}

/** A rock arch in the shape of a computer screen. The sea is the picture. (x, y) is its foot. */
function screenArch(a: Art, x: number, y: number, rock: Ramp, leaf: Ramp) {
  a.group(`translate(${x} ${y})`, () => {
    a.dot(0, 3, 126, 14, '#FFFFFF', 0.6);
    a.solid('M-40 -80C-38 -58 -46 -40 -58 -28H58C46 -40 38 -58 40 -80Z', { ...rock, light: rock.base, base: mix(rock.base, rock.deep, 0.4) }, { shade: 0.12 });
    a.solid(neat(blob([[-104, 0], [-96, -24], [-56, -38], [0, -36], [58, -38], [96, -24], [104, 0], [0, 10]], 0.8)), rock, { shade: 0.16 });
    // The thickness of the frame, seen through the opening
    a.flat(roundRect(-108, -236, 216, 142, 24) + hole(-101, -217, 186, 118, 16), mix(rock.deep, rock.shade, 0.5));
    a.flat('M85 -217L102 -230V-98H85Z', mix(rock.base, rock.deep, 0.45));
    // Light on the glass
    a.clip(roundRect(-101, -230, 202, 130, 20), () => {
      a.flat('M-70 -90L-8 -240H26L-36 -90Z', '#FFFFFF', 0.3);
      a.flat('M-20 -90L42 -240H52L-10 -90Z', '#FFFFFF', 0.24);
    });
    a.solid('M-96 -250C-60 -256 -20 -248 20 -252C52 -255 76 -252 92 -250C112 -248 122 -236 123 -216C126 -180 122 -150 125 -112C127 -84 118 -68 98 -65C60 -60 20 -66 -20 -63C-50 -60 -76 -62 -98 -65C-118 -68 -127 -82 -125 -110C-122 -150 -127 -180 -123 -216C-121 -238 -112 -248 -96 -250Z' + hole(-101, -230, 202, 130, 20), rock, {
      shade: 0.035,
      inside: () => {
        a.line('M-124 -92C-84 -84 -52 -96 -16 -88M-118 -172Q-112 -166 -106 -168M108 -146Q114 -150 122 -146M104 -190Q112 -186 124 -190', rock.deep, 4, 0.4);
        a.line('M12 -70C36 -76 52 -70 74 -74', rock.light, 4, 0.8);
      },
    });
    bead(a, 84, -83, 8, 7, 'turquoise');
    specks(a, [[62, -83], [47, -83]], 8, rock.deep, 0.7);
    // Grass that hangs over the top
    bush(a, -62, -250, 0.44, { paint: leaf, ground: false });
    palm(a, 58, -252, 0.5, { paint: leaf, ground: false });
    a.solid('M-122 -238C-118 -264 -72 -266 -40 -260C-10 -268 40 -266 70 -260C100 -266 124 -256 122 -234C119 -220 105 -222 102 -234C98 -242 88 -242 84 -234C79 -216 63 -218 60 -234C54 -243 38 -242 34 -233C30 -223 16 -223 12 -234C4 -243 -18 -242 -24 -232C-29 -210 -49 -212 -52 -232C-58 -242 -73 -242 -78 -232C-83 -216 -99 -218 -102 -232C-106 -225 -119 -226 -122 -238Z', leaf, { shade: 0.14 });
  });
}

/** A lighthouse far out at sea: a One that carries a shining Zero. */
function lighthouse(a: Art, x: number, y: number, s: number, haze: Haze) {
  const [wall, stripe, roof] = [hazed('snow', haze), hazed('coral', haze), hazed('blue', haze)];
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    glow(a, 0, -118, 60, 60, '#FFF3B0', 0.9);
    a.solid('M-17 0L-12 -100H12L17 0Z', wall, {
      shade: 0.16,
      inside: () => a.flat('M-20 -22H20V-44H-20ZM-20 -66H20V-86H-20Z', a.linear([[0, stripe.base], [0.6, stripe.base], [1, stripe.deep]], 0)),
    });
    a.flat(roundRect(-19, -106, 38, 9, 4), roof.base);
    bead(a, 0, -116, 10, 11, 'yellow');
    a.flat('M-14 -122C-14 -140 14 -140 14 -122Z', stripe.deep);
    a.dot(0, -139, 3, 3, roof.base);
  });
}

function sailboat(a: Art, x: number, y: number, s: number, haze: Haze) {
  const [hull, sail] = [hazed('coral', haze), hazed('snow', haze)];
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.line('M0 -8V-78', hazed('bark', haze).base, 4);
    a.solid('M4 -78C28 -62 38 -40 38 -16H4Z', sail, { shade: 0.1 });
    a.solid('M-5 -68C-20 -54 -28 -34 -30 -16H-5Z', hazed('blue', [haze[0], 0.3]), { shade: 0.1 });
    a.solid('M-40 -12H44C40 6 28 10 0 10C-26 10 -36 4 -40 -12Z', hull, { shade: 0.16 });
    a.line('M-52 11q12 -5 24 0t24 0t24 0t24 0', '#FFFFFF', 4, 0.7);
  });
}

function starfish(a: Art, x: number, y: number, r: number, paint: Paint, turn: number) {
  a.shadow(x + r * 0.15, y + r * 0.3, r * 1.2, r * 0.7, 0.3, '#B0683A');
  a.group(`translate(${x} ${y}) scale(1 .72) rotate(${turn})`, () => {
    lump(a, star(0, 0, r, r * 0.46, 5, -90, 0.42), [-r * 0.1, -r * 0.2], paint, 0.88);
    const arms = [0, 1, 2, 3, 4].map((i): Point => [round(Math.sin(i * 1.2566) * r * 0.5), round(-Math.cos(i * 1.2566) * r * 0.5)]);
    specks(a, [...arms, [0, 0]], r * 0.15, '#FFFFFF', 0.7);
  });
}

/** A scallop shell. Its ribs look like the sign for a wireless signal. */
function shell(a: Art, x: number, y: number, r: number, paint: Paint, turn: number) {
  const c = hazed(paint);
  a.shadow(x + r * 0.15, y + r * 0.16, r * 1.2, r * 0.36, 0.3, '#B0683A');
  a.group(`translate(${x} ${y}) rotate(${turn}) scale(${round(r * 10) / 1000})`, () => {
    a.solid('M-22 -6L22 -6L30 14C16 20 -16 20 -30 14Z', c, { shade: 0.1 });
    a.solid('M0 6C-34 -4 -92 -30 -98 -62C-98 -80 -78 -86 -70 -82C-68 -100 -44 -106 -34 -98C-26 -112 26 -112 34 -98C44 -106 68 -100 70 -82C78 -86 98 -80 98 -62C92 -30 34 -4 0 6Z', c, {
      shade: 0.07,
      inside: () => {
        a.line('M-62 -46Q0 -92 62 -46M-40 -26Q0 -54 40 -26', c.deep, 9, 0.55);
        a.dot(0, -10, 9, 8, c.deep, 0.55);
      },
    });
  });
}

/** Short bright wave crests in one path. They grow towards the viewer. */
function waves(a: Art, top: number, bottom: number, count: number, opacity = 0.5) {
  let d = '';
  for (let i = 0; i < count; i++) {
    const near = (i + 0.5) / count;
    const w = 26 + near * 74;
    const x = Math.round(((i * 0.618 + 0.06) % 1) * 1640 - 60); // The golden ratio keeps them evenly apart
    d += `M${x} ${Math.round(top + (bottom - top) * near ** 1.2)}q${round(w / 2)} ${round(-3 - near * 5)} ${round(w)} 0q${round(-w / 2)} ${round(-1 - near * 1.5)} ${round(-w)} 0Z`;
  }
  a.flat(d, '#FFFFFF', opacity);
}

/** A pool between rocks, seen from slightly above. (x, y) is its centre. */
function rockPool(a: Art, x: number, y: number, rx: number, ry: number, stone: Ramp) {
  a.shadow(x + 16, y + ry * 0.7, rx * 1.6, ry * 1.4, 0.5, '#C98246');
  a.dot(x, y, rx, ry, a.linear([[0, '#12899F'], [0.5, '#2CC5C4'], [1, '#9DF3E2']]));
  a.dot(x + rx * 0.05, y + ry * 0.26, rx * 0.74, ry * 0.56, '#C9FFF2', 0.35);
  a.line(`M${round(x - rx * 0.5)} ${round(y + ry * 0.16)}q${round(rx * 0.14)} -5 ${round(rx * 0.28)} 0t${round(rx * 0.28)} 0M${round(x + rx * 0.18)} ${round(y + ry * 0.45)}q${round(rx * 0.12)} -4 ${round(rx * 0.24)} 0`, '#FFFFFF', 4, 0.75);
  for (const [dx, dy, w, h] of [[-0.6, -0.52, 0.56, 0.3], [0.62, -0.5, 0.6, 0.36], [0, -0.62, 0.86, 0.54], [-1.02, 0.18, 0.5, 0.42], [1.06, 0.24, 0.56, 0.5], [-0.78, 0.92, 0.46, 0.26], [-0.34, 1.16, 0.4, 0.17], [0.78, 1, 0.56, 0.3], [0.3, 1.2, 0.42, 0.15]] as const) {
    boulder(a, Math.round(x + dx * rx), Math.round(y + dy * ry), Math.round(w * rx), Math.round(h * rx), stone, dx * 0.05);
  }
}

const beach = background('bg-beach', (a) => {
  const air: Haze = ['#C6ECFF', 0.16];
  const far: Haze = ['#CDEFFF', 0.34];
  const sandstone: Ramp = { light: '#FFE6C0', base: '#F4BE88', deep: '#D28A64', shade: '#9F5F58' };
  const slate: Ramp = { light: '#E6ECFF', base: '#AFBEEA', deep: '#7C8DCB', shade: '#4B5AA3' };
  /** The line where the sea meets the sand. */
  const shoreline = (dy: number, swell = 0): Point[] =>
    Array.from({ length: 17 }, (_, i) => {
      const x = -20 + i * 103;
      return [x, Math.round(684 - 64 * ((x - 680) / 920) ** 2 + dy + swell * (Math.sin(i * 1.9) + 0.6 * Math.sin(i * 0.8 + 1)))];
    });

  // Sky
  a.flat('M0 0H1600V520H0Z', a.linear([[0, '#46AEF8'], [0.45, '#8AD2FD'], [0.8, '#CFF0FF'], [1, '#F1FBFF']]));
  glow(a, 470, 88, 520, 420, '#FFFFFF', 0.6);
  glow(a, 470, 88, 170, 170, '#FFF1A8', 0.9);
  a.ball(470, 88, 50, 50, 'yellow', { gloss: false, shade: 0.05 });
  a.shine(452, 66, 14, 7, -34, 0.6);
  cumulus(a, 1140, 180, 0.9, ['#9ADAFF', 0.1]);
  cumulus(a, 740, 122, 0.5, ['#9ADAFF', 0.28], true);
  cumulus(a, 1520, 250, 0.56, ['#9ADAFF', 0.24], true);
  for (const [x, s] of [[360, 0.6], [600, 0.5], [800, -0.7], [1040, 0.46], [1262, 0.5]] as const) cloudBank(a, x, 501, s, '#FFFFFF', '#E3F5FF');

  // Sea
  a.flat('M0 500H1600V720H0Z', a.linear([[0, '#2F9FE0'], [0.16, '#25B4DA'], [0.42, '#3ED3D0'], [0.72, '#93EEDC'], [1, '#D2F8E6']]));
  a.line('M0 501H1600', '#FFFFFF', 3, 0.45);
  glow(a, 620, 596, 330, 26, '#C6FFF0', 0.6);
  glow(a, 1010, 566, 260, 18, '#A8F7EA', 0.5);
  boulder(a, 905, 508, 110, 24, hazed('leaf', far));
  lighthouse(a, 905, 490, 0.92, far);
  sailboat(a, 690, 532, 0.8, ['#CDEFFF', 0.2]);
  waves(a, 512, 646, 26);

  // The green headland and the screen arch
  a.dot(1540, 642, 150, 16, '#FFFFFF', 0.6);
  a.solid('M1436 636C1440 616 1424 596 1440 560C1452 530 1446 500 1470 474C1500 444 1550 430 1640 424V644C1560 652 1490 650 1436 636Z', hazed(sandstone, air), {
    shade: 0.05,
    inside: () => a.line('M1444 586C1480 578 1510 594 1600 582M1452 530C1490 522 1530 540 1600 528', sandstone.deep, 5, 0.35),
  });
  bush(a, 1494, 462, 0.5, { haze: air, ground: false, paint: 'forest' });
  palm(a, 1562, 430, 0.9, { haze: air, ground: false });
  a.solid('M1424 500C1440 452 1500 410 1640 396V478C1620 500 1604 500 1596 480C1584 466 1566 468 1560 484C1552 508 1530 506 1526 488C1518 478 1502 482 1498 496C1490 520 1470 516 1466 500C1456 494 1446 520 1424 500Z', hazed('leaf', air), { shade: 0.08 });
  screenArch(a, 1270, 616, hazed(sandstone, air), hazed('leaf', air));

  // Sand, with the wet edge first
  a.flat(between(shoreline(-26, 5), shoreline(30)), '#E9FFF6', 0.5);
  land(a, shoreline(0), 900, [[0, '#D9BB92'], [0.12, '#EBCD9E'], [1, '#EBCD9E']]);
  a.flat(between(shoreline(-9, 4), shoreline(7, 3)), '#FFFFFF', 0.95);
  land(a, shoreline(34, 3), 900, [[0, '#FFEBC4'], [0.35, '#FFE0AC'], [1, '#F6C688']], { color: '#FFF8E6', width: 10, opacity: 0.8 });
  glow(a, 520, 740, 460, 70, '#FFF7E0', 0.7);
  const ripples = (dx: number, dy: number) => ([[380, 756, 140], [560, 842, 190], [860, 776, 170], [640, 734, 100], [900, 866, 150]] as const).map(([x, y, w]) => `M${x + dx} ${y + dy}q${w / 4} -9 ${w / 2} 0t${w / 2} 0`).join('');
  a.line(ripples(0, 0), '#E3A766', 4, 0.35);
  a.line(ripples(3, 5), '#FFF6E0', 4, 0.6);
  const roll = dice(7);
  const grains = (count: number) => Array.from({ length: count }, (): Point => [roll(10, 1590), roll(738, 892)]);
  specks(a, grains(34), 3, '#CF8E45', 0.45);
  specks(a, grains(16), 5, '#DDA35C', 0.5);
  specks(a, grains(18), 4, '#FFFFFF', 0.7);

  // Stepping stones: a keyboard, plugged into the screen
  const keys = { sky: { light: '#E6F4FF', base: '#A9D3FA', deep: '#6FA3E2', shade: '#4A75B8' }, mint: { light: '#DDFFF6', base: '#8FE8D4', deep: '#3DB5A4', shade: '#1F7F78' }, sun: { light: '#FFF4C9', base: '#FFDB78', deep: '#E9A23C', shade: '#A8691F' }, coral: { light: '#FFCFC6', base: '#FF9C90', deep: '#E26B70', shade: '#A92B55' } };
  cable(a, 'M1158 692C1150 668 1206 674 1206 650C1206 634 1218 624 1234 618', 9, 'blue', 9);
  a.pill(1229, 606, 22, 17, 'snow', { r: 6, gloss: false, rotate: -22 });
  for (const [x, y, w, paint, turn] of [[1156, 706, 58, 'sky', 0], [1106, 746, 76, 'sun', undefined], [1132, 802, 98, 'coral', 90], [1200, 878, 126, 'mint', undefined]] as const) keycap(a, x, y, w, keys[paint], turn);

  // Palms: the trunk is a cable, and so are the roots
  cablePalm(a, [18, 706], [58, 446], 118, hazed('wood', air), hazed('forest', air));
  a.shadow(70, 728, 150, 14, 0.3, '#B0683A');
  bush(a, 26, 722, 1.05, { paint: 'forest', ground: false });
  bush(a, 100, 726, 0.76, { ground: false });
  a.flat('M160 742C260 756 380 806 500 860C480 868 456 866 440 862C360 822 250 778 150 760Z', a.linear([[0, '#B9713C', 0.36], [0.5, '#B9713C', 0.26], [1, '#B9713C', 0]], 0));
  cable(a, 'M150 748C188 764 226 756 262 770S290 822 336 836', 14, 'blue', 12);
  a.group('translate(336 836) rotate(16)', () => {
    a.shadow(34, 16, 60, 12, 0.3, '#B0683A');
    a.pill(56, -11, 26, 7, 'metal', { gloss: false });
    a.pill(56, 4, 26, 7, 'metal', { gloss: false });
    a.pill(-6, -10, 22, 20, 'blue', { gloss: false });
    a.pill(8, -18, 54, 36, 'snow', { r: 13 });
  });
  cable(a, 'M146 748C116 766 90 762 54 790', 14, 'blue', 12);
  cablePalm(a, [148, 752], [250, 262], 194, 'wood', RAMPS.leaf);
  a.flat('M84 790C104 750 132 746 152 748C176 746 204 756 222 790Z', a.linear([[0, '#FFE8BD'], [0.5, '#FFE0AE'], [1, '#FFDDA6', 0]]));

  // The corners in front
  rockPool(a, 1478, 812, 116, 40, slate);
  starfish(a, 1352, 868, 26, 'coral', 14);
  starfish(a, 742, 872, 24, 'orange', -10);
  shell(a, 520, 884, 24, 'pink', -12);
  boulder(a, 30, 900, 190, 104, slate, 0.05);
  boulder(a, 138, 904, 96, 50, slate);
});

/* ---------- Number Kingdom ---------- */

/** The dots of a die, as centres from -1 to 1. */
const PIPS: Record<number, Point[]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
};

/** A big toy cube with dots to count. (x, y) is the middle of the lower front edge. Under another cube it needs no `top`. */
function numberCube(a: Art, x: number, y: number, size: number, paint: Paint, pips: number, top = true) {
  const r = hazed(paint);
  const [left, right, up, depth, rise] = [x - size / 2, x + size / 2, y - size, size * 0.3, size * 0.17];
  const corner = size * 0.13;
  a.flat(neat(`M${left + corner} ${y}H${right - corner * 0.4}L${right + depth - corner * 0.3} ${y - rise - corner * 0.5}Q${right + depth} ${y - rise - corner} ${right + depth} ${y - rise - corner * 2}V${up - rise + corner}Q${right + depth} ${up - rise} ${right + depth - corner} ${up - rise}H${left + depth + corner * 0.4}L${left} ${up + corner}Z`), a.linear([[0, r.deep], [0.6, r.deep], [1, r.shade]], 60));
  if (top) a.flat(neat(`M${left + corner * 0.6} ${up + corner}L${left + depth} ${up - rise}H${right + depth - corner}Q${right + depth} ${up - rise} ${right + depth - corner * 0.8} ${up - rise + corner * 0.6}L${right} ${up + corner}Z`), a.linear([[0, mix(r.light, '#FFFFFF', 0.35)], [1, r.light]], 0));
  a.solid(neat(roundRect(left, up, size, size, corner)), r, { shade: 0.05 });
  const spread = size * 0.23;
  const dots = (dx: number, dy: number) => PIPS[pips].map(([px, py]): Point => [Math.round(x + px * spread + dx), Math.round(up + size / 2 + py * spread + dy)]);
  specks(a, dots(0, 0), size * 0.2, r.shade, 0.55);
  specks(a, dots(size * 0.012, size * 0.018), size * 0.17, '#FFF9EA');
  a.shine(left + size * 0.17, up + size * 0.1, size * 0.08, size * 0.032, -10, 0.7);
}

/** A flag that waves to the right from the top of a pole at (x, y). */
function pennant(a: Art, x: number, y: number, s: number, r: Ramp) {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.flat('M0 0C16 -8 26 8 46 -2L36 10L46 24C28 32 16 16 0 24Z', a.linear([[0, r.base], [0.35, r.light], [0.7, r.base], [1, r.deep]], 0));
  });
}

/** A castle tower of stacked blocks. A tower of three blocks has three windows. */
function blockTower(a: Art, x: number, y: number, size: number, count: number, wall: Ramp, roof: Ramp, flag?: Ramp) {
  const top = y - size * count;
  if (flag) {
    a.line(`M${x} ${top - size}v${round(-size * 0.95)}`, roof.shade, size * 0.08);
    pennant(a, x + 1, round(top - size * 1.95), size / 52, flag);
  }
  for (let i = 0; i < count; i++) {
    const [left, up] = [x - size / 2, y - size * (i + 1)];
    lump(a, roundRect(left, up, size, size, size * 0.12), [left + size * 0.1, up + size * 0.1], i % 2 === 0 ? wall : { ...wall, base: mix(wall.base, wall.light, 0.3) }, 0.93);
    a.flat(roundRect(round(x - size * 0.13), round(up + size * 0.26), size * 0.26, size * 0.46, size * 0.13), a.linear([[0, '#FFF6CF'], [1, '#FFD98A']]));
  }
  a.solid(neat(`M${x - size * 0.72} ${top}C${x - size * 0.42} ${top - size * 0.34} ${x - size * 0.16} ${top - size * 0.8} ${x} ${top - size * 1.3}C${x + size * 0.16} ${top - size * 0.8} ${x + size * 0.42} ${top - size * 0.34} ${x + size * 0.72} ${top}C${x + size * 0.4} ${top + size * 0.17} ${x - size * 0.4} ${top + size * 0.17} ${x - size * 0.72} ${top}Z`), roof, { shade: 0.14 });
}

/** The castle of the numbers one to five. (x, y) is the middle of the gate. */
function numberCastle(a: Art, x: number, y: number, s: number, haze: Haze) {
  const paint = (name: Paint, light = 0.12) => hazed(hazed(name, ['#FFFFFF', light]), haze);
  const [purple, pink, yellow, snow] = [paint('purple', 0.3), paint('pink'), paint('yellow'), paint({ light: '#FFFFFF', base: '#F3ECFF', deep: '#C9B6F0', shade: '#9C86D6' }, 0)];
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    blockTower(a, 4, 0, 42, 5, snow, purple, yellow);
    blockTower(a, 82, 0, 40, 4, yellow, pink, purple);
    blockTower(a, -80, 0, 40, 3, pink, purple, yellow);
    blockTower(a, 140, 4, 38, 2, snow, purple);
    blockTower(a, -138, 4, 38, 1, yellow, pink);
    // The wall with the gate, between the towers
    const wall = 'M-62 6V-58H-46V-46H-30V-58H-14V-46H2V-58H18V-46H34V-58H50V-46H62V6Z';
    a.solid(wall, snow, { shade: 0.05 });
    a.flat('M-26 6V-14C-26 -40 26 -40 26 -14V6Z', purple.deep);
    a.flat('M-19 6V-13C-19 -32 19 -32 19 -13V6Z', a.linear([[0, '#FFE7A6'], [1, '#FFF7DC']]));
  });
}

/** A hot-air balloon: a Zero that flies. (x, y) is the middle of the balloon. */
function airBalloon(a: Art, x: number, y: number, s: number, haze: Haze) {
  const [purple, yellow, pink, basket] = [hazed('purple', haze), hazed('yellow', haze), hazed('pink', haze), hazed('bark', haze)];
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.line('M-26 58L-13 96M26 58L13 96', basket.deep, 3);
    a.solid('M0 -76C46 -76 74 -44 74 -8C74 30 40 48 24 72H-24C-40 48 -74 30 -74 -8C-74 -44 -46 -76 0 -76Z', purple, {
      shade: 0.09,
      inside: () => {
        a.flat('M0 -80C32 -76 46 -44 46 -8C46 28 24 50 14 76H-14C-24 50 -46 28 -46 -8C-46 -44 -32 -76 0 -80Z', a.linear([[0, yellow.light], [0.5, yellow.base], [1, yellow.deep]], 20));
        a.flat('M0 -80C12 -76 17 -44 17 -8C17 28 9 50 5 76H-5C-9 50 -17 28 -17 -8C-17 -44 -12 -76 0 -80Z', a.linear([[0, pink.light], [0.6, pink.base], [1, pink.deep]], 20));
      },
    });
    a.shine(-38, -42, 14, 7, -44, 0.65);
    a.solid('M-17 92H17L14 114C8 118 -8 118 -14 114Z', basket, { shade: 0.12 });
  });
}

/** A fence that is also an abacus. The rods show ways to make five. (x, y) is the middle between the posts. */
function abacusFence(a: Art, x: number, y: number, w: number) {
  const half = w / 2;
  for (const side of [-1, 1]) a.shadow(x + side * half + 14, y, 34, 8, 0.3, '#47249E');
  const beads: Paint[] = ['pink', 'yellow', 'turquoise'];
  const lights: Point[] = [];
  [1, 2, 3].forEach((left, row) => {
    const rod = y - 104 + row * 33;
    a.line(`M${x - half} ${rod}H${x + half}`, '#8E7CC9', 5);
    a.line(`M${x - half} ${rod - 1}H${x + half}`, '#E9E2FF', 1.6);
    for (let i = 0; i < 5; i++) {
      const bx = i < left ? x - half + 28 + i * 27 : x + half - 28 - (4 - i) * 27;
      bead(a, bx, rod, 13, 15, beads[row]);
      lights.push([bx - 5, rod - 6]);
    }
  });
  specks(a, lights, 5.5, '#FFFFFF', 0.7);
  for (const side of [-1, 1]) {
    a.pill(x + side * half - 11, y - 126, 22, 130, 'cream', { r: 9 });
    a.ball(x + side * half, y - 132, 16, 16, 'purple');
  }
}

/** A lollipop tree with fruit to count. (x, y) is its foot. */
function countingTree(a: Art, x: number, y: number, s: number, crown: Paint, fruit: Paint, count: number, haze: Haze) {
  const [leaf, bark] = [hazed(crown, haze), hazed('bark', haze)];
  glow(a, x + 46 * s, y + 3 * s, 120 * s, 15 * s, '#5B3AB0', 0.34 * (1 - haze[1]));
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.solid('M-9 -110C-8 -50 -10 -20 -20 0C-8 6 8 6 20 0C10 -20 8 -50 9 -110Z', bark, { shade: 0.2 });
    a.ball(0, -152, 74, 72, leaf, {
      gloss: false,
      inside: () => {
        a.dot(30, -112, 30, 20, leaf.deep, 0.28);
        a.dot(-24, -104, 18, 11, leaf.deep, 0.2);
        a.dot(44, -152, 13, 10, leaf.deep, 0.2);
        a.dot(-10, -186, 26, 15, leaf.light, 0.35);
      },
    });
    a.shine(-34, -190, 17, 8, -38, 0.5);
    const fruits = ([[-30, -150], [22, -174], [36, -128], [-2, -122], [-14, -196]] as Point[]).slice(0, count);
    for (const [fx, fy] of fruits) bead(a, fx, fy, 11, 11, fruit, haze);
    specks(a, fruits.map(([fx, fy]): Point => [fx - 4, fy - 4]), 5, '#FFFFFF', 0.75);
  });
}

/** A piece of road with a soft kerb on the shaded side. */
function road(a: Art, d: string, far: string, near: string) {
  a.raw(`<path d="${d}" fill="#C58BB4" opacity=".5" transform="translate(3 6)"/>`);
  a.flat(d, a.linear([[0, far], [1, near]]));
}

const kingdom = background('bg-kingdom', (a) => {
  const dusk: Haze = ['#FFDCCB', 0.34];
  const lilac: Ramp = { light: '#DDC8FF', base: '#B79AF3', deep: '#8D6BE0', shade: '#6340B4' };

  // Sky of a late afternoon
  a.flat('M0 0H1600V640H0Z', a.linear([[0, '#8B8CF3'], [0.26, '#B5A3F8'], [0.5, '#EBBEE6'], [0.72, '#FFD5BE'], [0.9, '#FFEBC2']]));
  glow(a, 300, 340, 640, 400, '#FFD8CC', 0.8);
  glow(a, 300, 340, 250, 250, '#FFF6D2', 0.95);
  a.ball(300, 340, 54, 54, { light: '#FFF6D0', base: '#FFE08A', deep: '#FFC46B', shade: '#F08C1A' }, { gloss: false, shade: 0.05 });
  cumulus(a, 560, 170, 0.74, ['#FFC9DC', 0.42]);
  cumulus(a, 1010, 118, 0.5, ['#D9B8F5', 0.45], true);
  cumulus(a, 1480, 250, 0.8, ['#FFC4DC', 0.46], true);
  // Thin evening clouds that fade at both ends
  const wisp = a.linear([[0, '#FFF4E6', 0], [0.35, '#FFF4E6', 0.75], [0.7, '#FFF4E6', 0.6], [1, '#FFF4E6', 0]], 0);
  a.flat('M30 246C110 222 190 236 250 232C310 228 350 240 390 244C330 254 290 246 230 252C160 260 110 244 30 246Z', wisp);
  a.flat('M1040 344C1110 320 1170 336 1240 328C1310 320 1360 338 1420 338C1350 352 1300 340 1240 350C1170 360 1110 342 1040 344Z', wisp);
  airBalloon(a, 1236, 196, 0.92, ['#F3C4E4', 0.2]);

  // Far mountains and hills
  land(a, [[-10, 462], [130, 418], [290, 470], [460, 432], [640, 486], [820, 452], [1010, 484], [1190, 420], [1340, 462], [1490, 404], [1610, 440]], 640, [[0, '#C3A9F4'], [0.6, '#EDC5E8'], [1, '#FFDDD0']], { color: '#EBD9FF', width: 8, opacity: 0.6 });
  land(a, [[-10, 540], [160, 498], [380, 540], [560, 548], [800, 520], [1040, 548], [1230, 532], [1420, 496], [1610, 524]], 680, [[0, '#B9DDB2'], [0.5, '#CFE3BE'], [1, '#E9E8C6']], { color: '#F6F9D2', width: 8, opacity: 0.8 });

  // The castle on its hill
  a.flat('M220 672C470 650 620 560 806 550C990 560 1130 650 1380 672Z', a.linear([[0, '#C9E8AE'], [1, '#A9D8A4']]));
  road(a, 'M794 550C790 566 838 574 858 586C876 598 862 616 836 640H904C930 624 946 608 926 590C900 568 822 562 818 550Z', '#FFF3D4', '#FFEAC0');
  for (const [x, y, s, paint] of [[592, 606, 0.36, 'leaf'], [636, 590, 0.44, 'purple'], [1012, 596, 0.46, 'leaf'], [968, 578, 0.34, 'pink'], [1062, 616, 0.4, 'purple']] as const) {
    a.group(`translate(${x} ${y}) scale(${s})`, () => {
      const crown = hazed(paint, ['#F5D6D2', 0.45]);
      a.line('M0 0V-80', hazed('bark', ['#F5D6D2', 0.45]).base, 16);
      bead(a, 0, -118, 58, 56, crown);
    });
  }
  numberCastle(a, 806, 552, 0.94, dusk);

  // Lavender on the left, a green hill on the right
  land(a, [[-10, 586], [170, 562], [380, 590], [600, 640], [800, 690]], 760, [[0, '#C8AEF7'], [0.5, '#B395EF'], [1, '#A07FE6']], { color: '#EBDDFF', width: 10, opacity: 0.8 }, () => {
    for (const [d, color, opacity] of [
      ['M-20 626C160 598 340 622 640 712M-20 664C140 634 300 652 520 730M-20 700C100 676 240 690 400 740', '#8F6CDD', 0.34],
      ['M-20 616C160 588 340 612 650 700M-20 654C140 624 300 642 540 722M-20 690C100 666 240 680 410 734', '#E3D0FF', 0.6],
    ] as const) a.line(d, color, 9, opacity);
  });
  countingTree(a, 404, 604, 0.62, 'pink', 'yellow', 1, ['#F0CDE4', 0.3]);
  countingTree(a, 300, 640, 0.82, 'leaf', 'coral', 2, ['#EBD5D8', 0.2]);
  land(a, [[500, 716], [660, 676], [860, 636], [1060, 602], [1280, 574], [1460, 570], [1610, 584]], 760, [[0, '#BCE59A'], [0.5, '#8FD384'], [1, '#6FC27C']], { color: '#EDFABF', width: 10, opacity: 0.85 });
  road(a, 'M848 636C800 648 640 666 640 694C640 712 656 722 668 740H830C812 712 796 692 800 674C806 654 880 652 912 626Z', '#FFEFC9', '#FFE4B0');
  countingTree(a, 1226, 618, 0.74, 'purple', 'yellow', 3, ['#EBD5D8', 0.2]);
  countingTree(a, 1356, 652, 0.96, 'leaf', 'pink', 4, ['#EBD5D8', 0.1]);

  // The level meadow in front
  const meadow: Point[] = [[-10, 700], [240, 712], [520, 724], [800, 722], [1080, 712], [1360, 698], [1610, 684]];
  land(a, meadow, 900, [[0, lilac.light], [0.3, '#BFA3F6'], [1, '#8F70E2']], { color: '#F3E8FF', width: 12, opacity: 0.8 }, () => {
    glow(a, 420, 750, 620, 80, '#FFF1E0', 0.6);
    road(a, 'M668 718C700 744 742 756 738 782C730 822 560 850 470 910H1050C1010 870 996 850 1000 812C1004 770 900 742 822 714Z', '#FFE8B8', '#FFD48F');
    for (const [x, y, s] of [[786, 740, 0.4], [832, 757, 0.52], [866, 779, 0.66], [864, 808, 0.82], [812, 836, 1], [742, 874, 1.2]] as const) {
      if (s === 0.4 || s === 0.66 || s === 1) a.dot(x, y, 27 * s, 10 * s, '#EDB566', 0.5);
      if (s === 0.4 || s === 0.66 || s === 1) a.dot(x, y, 13 * s, 4.6 * s, '#FFE0A6');
      else a.line(`M${x - 24 * s} ${y}h${48 * s}`, '#EDB566', 11 * s, 0.5);
    }
  });
  a.shadow(130, 790, 250, 26, 0.34, '#47249E');
  a.shadow(300, 806, 110, 16, 0.3, '#47249E');
  a.pill(52, 330, 12, 180, 'cream', { r: 6, gloss: false });
  a.ball(58, 326, 13, 13, 'pink');
  pennant(a, 64, 344, 1.9, RAMPS.yellow);
  numberCube(a, 40, 776, 92, 'purple', 1, false);
  numberCube(a, 40, 684, 92, 'purple', 2, false);
  numberCube(a, 40, 592, 92, 'purple', 3);
  numberCube(a, 152, 790, 92, 'yellow', 1, false);
  numberCube(a, 152, 698, 92, 'yellow', 2);
  numberCube(a, 262, 804, 92, 'pink', 1);
  countingTree(a, 1516, 736, 1.2, 'forest', 'yellow', 5, ['#EBD5D8', 0]);
  abacusFence(a, 1366, 798, 206);
  const pinkBloom: Bloom = { petal: '#FFC9DF', shade: '#E45C99', heart: '#FBBF24' };
  const whiteBloom: Bloom = { petal: '#FFFFFF', shade: '#B79AF3', heart: '#FBBF24' };
  tufts(a, [[330, 866, 1.1], [30, 846, 1.2], [210, 890, 1.3], [1190, 852, 1], [1424, 872, 1.3], [1560, 850, 1.2], [420, 780, 0.7], [1130, 768, 0.6], [470, 884, 1.1]], '#7A58CC', 0.75);
  flowers(a, [[24, 900, 62], [92, 904, 40], [146, 898, 58], [262, 902, 52], [1246, 904, 40], [1334, 900, 58], [1470, 900, 48], [1580, 896, 66]], 1.05, pinkBloom);
  flowers(a, [[60, 902, 34], [118, 906, 70], [196, 902, 36], [304, 906, 34], [1290, 906, 32], [1384, 904, 40], [1526, 902, 60], [1556, 908, 34]], 0.86, whiteBloom);
});

/* ---------- Letter Forest ---------- */

/** Small leaves over a big crown: light ones towards the sun, dark ones in the shade. */
function leaves(a: Art, cx: number, cy: number, r: number, crown: Ramp, count: number) {
  const [sunny, shady]: [string[], string[]] = [[], []];
  for (let i = 1; i <= count; i++) {
    const [angle, far] = [i * 2.4, Math.sqrt(i / count) * 0.9];
    const [dx, dy] = [Math.cos(angle) * far, Math.sin(angle) * far];
    const [x, y, s] = [Math.round(cx + dx * r), Math.round(cy + dy * r), r * 0.075];
    const turn = angle * 1.7;
    const [ux, uy] = [Math.cos(turn) * s, Math.sin(turn) * s * 0.8];
    const leaf = `M${x} ${y}q${round(ux * 0.9 - uy)} ${round(uy * 0.9 + ux)} ${round(ux * 2.4)} ${round(uy * 2.4)}q${round(uy - ux * 0.9)} ${round(-ux - uy * 0.9)} ${round(-ux * 2.4)} ${round(-uy * 2.4)}Z`;
    (dx + dy < 0.1 ? sunny : shady).push(leaf);
  }
  a.flat(sunny.join(''), crown.light, 0.42);
  a.flat(shady.join(''), crown.deep, 0.34);
}

/** A big lollipop tree. (x, y) is its foot, `h` the height of the middle of the crown. */
function lollipopTree(a: Art, x: number, y: number, r: number, h: number, crown: Ramp, bark: Ramp) {
  const w = r * 0.13;
  a.solid(neat(`M${x - w * 0.8} ${y - h}C${x - w * 0.7} ${y - h * 0.4} ${x - w} ${y - w * 2.2} ${x - w * 2} ${y}C${x - w} ${y + w * 0.5} ${x + w} ${y + w * 0.5} ${x + w * 2} ${y}C${x + w} ${y - w * 2.2} ${x + w * 0.7} ${y - h * 0.4} ${x + w * 0.8} ${y - h}Z`), bark, { shade: 0.22 });
  a.ball(x, y - h, r, r * 0.97, crown, {
    gloss: false,
    shade: 0.055,
    inside: () => {
      glow(a, x + r * 0.42, y - h + r * 0.62, r * 0.95, r * 0.6, crown.deep, 0.55);
      glow(a, x - r * 0.2, y - h - r * 0.36, r * 0.72, r * 0.5, crown.light, 0.4);
      if (r > 70) leaves(a, x, y - h, r, crown, Math.round(r / 5));
    },
  });
  a.shine(x - r * 0.46, y - h - r * 0.52, r * 0.2, r * 0.095, -40, 0.5);
}

/** A round paper lantern that hangs from (x, y). */
function lantern(a: Art, x: number, y: number, r: number, paint: Paint) {
  glow(a, x, y + r * 1.7, r * 3.2, r * 3.2, '#FFF0A8', 0.75);
  a.line(`M${x} ${y}v${round(r * 0.7)}`, '#8E5A34', r * 0.14);
  a.flat(roundRect(x - r * 0.42, y + r * 0.55, r * 0.84, r * 0.26, r * 0.1) + roundRect(x - r * 0.36, y + r * 2.52, r * 0.72, r * 0.24, r * 0.1), '#A8693F');
  a.ball(x, y + r * 1.66, r, r * 0.94, paint, {
    shade: 0.08,
    inside: () => {
      glow(a, x, y + r * 1.9, r * 0.9, r * 0.8, '#FFFBD6', 0.85);
      a.raw(`<path d="M${x - r * 0.46} ${y + r * 0.7}q${round(-r * 0.4)} ${round(r * 0.96)} 0 ${round(r * 1.92)}M${x + r * 0.46} ${y + r * 0.7}q${round(r * 0.4)} ${round(r * 0.96)} 0 ${round(r * 1.92)}" fill="none" stroke="${hazed(paint).deep}" stroke-width="${round(r * 0.06)}" opacity=".5"/>`);
    },
  });
}

/** A toadstool with a round cap. (x, y) is its foot. */
function toadstool(a: Art, x: number, y: number, s: number, paint: Paint, lean = 0) {
  glow(a, x + 16 * s, y, 72 * s, 13 * s, '#0F6A4E', 0.45);
  a.group(`translate(${x} ${y}) rotate(${lean}) scale(${s})`, () => {
    a.solid('M-15 -72C-12 -40 -17 -24 -23 -8C-20 6 20 6 23 -8C17 -24 12 -40 15 -72Z', 'cream', { shade: 0.16 });
    a.dot(0, -68, 50, 13, '#E8B98C');
    a.dot(-3, -70, 46, 10, '#FBDDB4');
    a.solid('M-62 -72C-66 -122 -32 -148 0 -148C32 -148 66 -122 62 -72C54 -58 -54 -58 -62 -72Z', paint, {
      shade: 0.09,
      inside: () => {
        for (const [cx, cy, rx, ry] of [[-28, -112, 12, 10], [16, -126, 10, 7.5], [36, -94, 10, 9], [2, -88, 9, 7], [-46, -82, 6, 6]] as const) a.dot(cx, cy, rx, ry, '#FFFDF2', 0.95);
      },
    });
    a.shine(-32, -130, 11, 5, -36, 0.6);
  });
}

/** A mailbox on a post, with a letter that peeks out. (x, y) is its foot. */
function mailbox(a: Art, x: number, y: number, s: number) {
  glow(a, x + 18 * s, y, 60 * s, 11 * s, '#0F6A4E', 0.45);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.pill(-8, -96, 16, 98, 'bark', { r: 6, gloss: false });
    a.solid('M-36 -88V-120C-36 -146 -14 -150 0 -150H42C62 -150 76 -138 76 -118V-96Q76 -88 68 -88Z', 'coral', { shade: 0.1 });
    a.flat('M-44 -88V-118C-44 -138 -30 -148 -14 -148C2 -148 16 -138 16 -118V-88Z', RAMPS.coral.shade);
    a.group('translate(-34 -112) rotate(-10)', () => {
      a.solid(roundRect(-22, -14, 46, 32, 4), 'snow', { shade: 0.08 });
      a.line('M-19 -10L1 5L21 -10', '#A9B7E2', 3);
      a.dot(1, 5, 5, 5, '#FF6B6B');
    });
    a.solid('M-46 -88H18V-82C18 -78 14 -76 10 -76H-38C-42 -76 -46 -80 -46 -84Z', 'coral', { shade: 0.1 });
    a.line('M46 -116V-168', '#FBBF24', 6);
    a.flat('M46 -170H70C73 -170 74 -166 72 -164L67 -158L72 -152C74 -149 73 -146 70 -146H46Z', '#FBBF24');
    a.shine(38, -138, 14, 4, 0, 0.6);
  });
}

/** An open book on a tree stump. (x, y) is the foot of the stump. */
function storyStump(a: Art, x: number, y: number, s: number, haze: Haze) {
  const [bark, wood, page, cover] = [hazed('bark', haze), hazed('wood', haze), hazed('cream', [haze[0], haze[1] * 0.4]), hazed('coral', haze)];
  glow(a, x + 14 * s, y, 110 * s, 14 * s, '#0F6A4E', 0.3);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.solid('M-52 -52C-50 -28 -56 -12 -72 0C-40 8 40 8 72 0C56 -12 50 -28 52 -52Z', bark, { shade: 0.16 });
    a.dot(0, -52, 53, 13, bark.deep);
    a.dot(-1, -54, 50, 11.5, a.linear([[0, wood.light], [1, wood.base]], 0));
    a.raw(`<path d="M-30 -54a30 6 0 1 0 60 0a30 6 0 1 0 -60 0ZM-13 -54a13 2.6 0 1 0 26 0a13 2.6 0 1 0 -26 0Z" fill="none" stroke="${wood.deep}" stroke-width="2" opacity=".6"/>`);
    a.flat('M-50 -96L-44 -58Q-18 -66 0 -56Q18 -66 44 -58L50 -96Z', cover.base);
    a.solid('M0 -62C-12 -74 -34 -74 -46 -68L-50 -104C-36 -112 -12 -110 0 -98Z', page, { shade: 0.03 });
    a.solid('M0 -62C12 -74 34 -74 46 -68L50 -104C36 -112 12 -110 0 -98Z', page, { shade: 0.05 });
    a.line('M-40 -98Q-22 -103 -9 -94M-39 -88Q-22 -93 -8 -84M-37 -78Q-22 -83 -7 -74M40 -98Q22 -103 9 -94M39 -88Q22 -93 8 -84M37 -78Q22 -83 7 -74', wood.deep, 2.4, 0.5);
  });
}

const forest = background('bg-forest', (a) => {
  const light = '#F3FBCB';
  const roll = dice(23);

  // The bright gap between the trees
  a.flat('M0 0H1600V720H0Z', a.linear([[0, '#9ADF8E'], [0.35, '#C8F0A8'], [0.75, '#EDF9C2'], [1, '#E2F5AE']]));
  glow(a, 780, 330, 640, 420, '#FFFFEC', 1);

  // Far trees: pale silhouettes, one path for each distance
  const wood = (trees: readonly (readonly [number, number, number])[], foot: number, color: string, fade: string) => {
    a.flat(trees.map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0ZM${round(x - r * 0.12)} ${round(y + r * 0.96)}L${round(x - r * 0.2)} ${foot}h${round(r * 0.4)}L${round(x + r * 0.12)} ${round(y + r * 0.96)}Z`).join(''), a.linear([[0, color], [0.6, color], [1, fade]]));
  };
  wood([[40, 300, 96], [210, 372, 70], [340, 296, 88], [486, 392, 60], [600, 424, 44], [688, 452, 32], [904, 446, 34], [996, 414, 48], [1118, 376, 66], [1262, 300, 90], [1400, 372, 72], [1560, 296, 98]], 590, '#D3F0AF', '#E6F7BB');
  wood([[120, 330, 92], [272, 408, 62], [408, 372, 74], [544, 466, 36], [1062, 460, 38], [1190, 392, 72], [1330, 410, 62], [1486, 332, 94]], 610, '#B5E49C', '#CDEEA6');
  land(a, [[-10, 574], [260, 590], [560, 578], [820, 586], [1120, 576], [1380, 592], [1610, 572]], 720, [[0, '#E9F8B4'], [1, '#C4E98F']], { color: '#FBFFDD', width: 8 });

  // Trees in the middle distance
  const mid = (paint: Paint, amount: number) => hazed(paint, [light, amount]);
  lollipopTree(a, 566, 622, 46, 126, mid('leaf', 0.5), mid('bark', 0.5));
  lollipopTree(a, 1050, 620, 50, 136, mid('lime', 0.44), mid('bark', 0.5));
  lollipopTree(a, 452, 640, 80, 216, mid('lime', 0.34), mid('bark', 0.4));
  lollipopTree(a, 1164, 642, 84, 232, mid('leaf', 0.36), mid('bark', 0.4));
  land(a, [[-10, 634], [220, 626], [480, 640], [800, 652], [1100, 642], [1370, 626], [1610, 636]], 760, [[0, '#CFF096'], [1, '#93D672']], { color: '#F3FFC4', width: 9 });
  lollipopTree(a, 326, 676, 112, 300, mid('leaf', 0.16), mid('bark', 0.2));
  lollipopTree(a, 1290, 680, 118, 318, mid('forest', 0.2), mid('bark', 0.2));

  // Sun rays
  for (const [x, w, reach, opacity] of [[330, 90, 760, 0.5], [500, 130, 720, 0.6], [716, 70, 640, 0.45], [860, 120, 600, 0.4]] as const) {
    a.flat(`M${x} -10H${x + w}L${x + w * 2.4 + reach * 0.62} ${reach}H${round(x + reach * 0.5)}Z`, a.linear([[0, '#FFFFE4', opacity], [0.6, '#FFFFE4', opacity * 0.45], [1, '#FFFFE4', 0]], 78));
  }

  storyStump(a, 806, 690, 0.92, [light, 0.22]);

  // The clearing in front
  land(a, [[-10, 716], [260, 706], [560, 714], [860, 718], [1180, 708], [1440, 712], [1610, 702]], 900, [[0, '#ACE275'], [0.4, '#74CB63'], [1, '#3A9F5C']], { color: '#EDFFB4', width: 11 }, () => {
    glow(a, 800, 748, 560, 80, '#F6FFB8', 0.75);
    for (const [x, y, rx, ry] of [[430, 802, 150, 26], [660, 852, 190, 30], [1020, 830, 170, 26], [1190, 778, 130, 20]] as const) glow(a, x, y, rx, ry, '#EEFFB0', 0.46);
  });

  // The two great trees that frame the clearing
  const bark: Ramp = { light: '#D9A06E', base: '#A8693F', deep: '#7F4A33', shade: '#57312B' };
  for (const [x, crown, cx, cy, r] of [[112, RAMPS.leaf, 92, 176, 232], [1500, RAMPS.forest, 1516, 168, 240]] as const) {
    glow(a, x + 70, 776, 230, 24, '#0F6A4E', 0.5);
    a.solid(neat(`M${x - 40} 330C${x - 38} 520 ${x - 44} 640 ${x - 62} 706C${x - 74} 748 ${x - 104} 766 ${x - 122} 780C${x - 60} 792 ${x + 60} 792 ${x + 126} 780C${x + 104} 766 ${x + 76} 748 ${x + 64} 706C${x + 46} 640 ${x + 38} 520 ${x + 42} 330Z`), bark, {
      shade: 0.1,
      inside: () => a.line(`M${x - 18} 440C${x - 14} 540 ${x - 24} 600 ${x - 20} 660M${x + 14} 420C${x + 18} 500 ${x + 10} 560 ${x + 20} 640M${x - 44} 740C${x - 34} 724 ${x - 30} 700 ${x - 30} 690`, bark.deep, 6, 0.5),
    });
    a.ball(cx, cy, r, r * 0.97, crown, {
      gloss: false,
      shade: 0.045,
      inside: () => {
        glow(a, cx + 90, cy + 150, 210, 130, crown.deep, 0.55);
        glow(a, cx - 60, cy - 70, 170, 120, crown.light, 0.45);
        leaves(a, cx, cy, r, crown, 46);
      },
    });
  }
  a.shine(-10, 60, 30, 14, -40, 0.45);
  a.shine(1412, 46, 40, 18, -40, 0.4);

  // A string of lanterns
  const strings: [Point, Point, Point, Point][] = [[[284, 60], [420, 170], [660, 150], [800, -14]], [[800, -14], [940, 150], [1180, 170], [1316, 60]]];
  const lights: Paint[] = ['yellow', 'coral', 'yellow', 'orange'];
  strings.forEach(([p0, p1, p2, p3], side) => {
    a.line(`M${p0}C${p1} ${p2} ${p3}`, '#8E5A34', 4);
    [0.18, 0.38, 0.58, 0.78].forEach((step, i) => {
      const t = side === 0 ? step : 1 - step;
      const at = (k: 0 | 1) => round((1 - t) ** 3 * p0[k] + 3 * (1 - t) ** 2 * t * p1[k] + 3 * (1 - t) * t * t * p2[k] + t ** 3 * p3[k]);
      lantern(a, at(0), at(1), 17, lights[i]);
    });
  });

  // Someone lives here
  a.flat('M66 762V676C66 628 158 628 158 676V764C130 770 94 770 66 762Z', RAMPS.bark.shade);
  a.solid('M74 760V678C74 638 150 638 150 678V761C124 766 98 766 74 760Z', 'orange', { shade: 0.08, inside: () => a.line('M99 640V770M125 640V770', RAMPS.orange.deep, 4, 0.55) });
  a.dot(112, 688, 15, 15, RAMPS.bark.deep);
  a.dot(112, 688, 11, 11, a.radial([[0, '#FFFBE0'], [1, '#FFD766']]));
  a.ball(138, 722, 5, 5, 'yellow', { gloss: false });
  a.solid('M54 762H170C176 762 176 776 170 776H54C48 776 48 762 54 762Z', 'metal', { shade: 0.2 });

  mailbox(a, 262, 796, 0.94);
  toadstool(a, 1392, 796, 1, 'coral');
  toadstool(a, 1330, 812, 0.6, 'coral', -8);
  toadstool(a, 1462, 818, 0.72, 'orange', 8);

  specks(a, Array.from({ length: 26 }, (): Point => [roll(420, 1240), roll(200, 690)]), 5, '#FFFFF0', 0.9);

  // Ferns and flowers in the corners
  for (const [x, y, size, turn] of [[34, 900, 150, 0], [1574, 900, 160, 0]] as const) {
    for (const [angle, sag] of [[-166, 0.3], [-14, 0.3], [-140, 0.2], [-40, 0.2], [-112, 0.06], [-68, 0.06]] as const) frond(a, x, y, angle + turn, size * 0.9, sag * size, size * 0.12, RAMPS.forest);
  }
  tufts(a, [[340, 858, 1.2], [206, 838, 1], [560, 886, 1.2], [1250, 862, 1.1], [1120, 890, 1.3], [420, 748, 0.6], [1180, 744, 0.6]], '#2E9E5B', 0.8);
  flowers(a, [[128, 902, 54], [190, 906, 42], [1420, 902, 40], [1490, 902, 46]], 1.05, { petal: '#FFFFFF', shade: '#BFE0B8', heart: '#FBBF24', stem: '#23845A' });
  flowers(a, [[152, 906, 84], [240, 904, 54], [1452, 906, 28], [1384, 904, 58]], 0.86, { petal: '#FFE08A', shade: '#F08C1A', heart: '#E66A1F', stem: '#23845A' });
});

/* ---------- Logic Lab ---------- */

/** A round window with a white frame. `view` draws what is outside, clipped to the glass. */
function porthole(a: Art, x: number, y: number, r: number, view: () => void) {
  glow(a, x + r * 0.06, y + r * 0.1, r * 1.36, r * 1.36, '#0B7F80', 0.5);
  a.clip(`M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`, () => {
    a.flat(`M${x - r} ${y - r}h${r * 2}v${r * 2}h${-r * 2}Z`, a.linear([[0, '#8FD0FA'], [0.55, '#CDEEFF'], [1, '#F6FDFF']]));
    view();
    a.flat(`M${x - r * 0.9} ${y + r}L${x + r * 0.2} ${y - r}H${x + r * 0.55}L${x - r * 0.55} ${y + r}Z`, '#FFFFFF', 0.2);
  });
  a.ring(x, y, r + 14, r + 14, 26, 'snow');
}

/** Laboratory glass with coloured liquid. (x, y) is the middle of its foot. */
function flask(a: Art, x: number, y: number, s: number, paint: Paint, kind: 'cone' | 'ball') {
  const liquid = hazed(paint);
  const [body, level] = kind === 'cone'
    ? ['M-13 -118H13V-78L44 -18C50 -6 44 0 34 0H-34C-44 0 -50 -6 -44 -18L-13 -78Z', -48]
    : ['M-13 -120H13V-84C34 -76 47 -60 47 -42C47 -18 27 0 0 0C-27 0 -47 -18 -47 -42C-47 -60 -34 -76 -13 -84Z', -46];
  const reach = kind === 'cone' ? 30 : 46;
  a.shadow(x + 8 * s, y + 1, 58 * s, 7 * s, 0.3, '#0B6470');
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.clip(body, () => {
      a.flat('M-60 -130H60V10H-60Z', '#F4FFFF', 0.62);
      a.flat(`M-60 ${level}H60V10H-60Z`, a.linear([[0, liquid.light], [0.35, liquid.base], [1, liquid.deep]], 60));
      a.dot(0, level, reach, 5.5, mix(liquid.light, '#FFFFFF', 0.45));
      a.dot(-14, -16, 5, 5, '#FFFFFF', 0.55);
      a.dot(6, -28, 3.4, 3.4, '#FFFFFF', 0.55);
      a.dot(16, -12, 2.6, 2.6, '#FFFFFF', 0.55);
      a.flat('M60 -130V10H-60V4C-6 4 20 0 34 -12C28 -40 8 -66 8 -130Z', '#0E8F86', 0.12);
    });
    a.flat(roundRect(-18, -126, 36, 10, 5), '#FFFFFF', 0.95);
    if (kind === 'cone') a.line('M-7 -108V-78L-31 -28', '#FFFFFF', 5, 0.75);
    else a.line('M-7 -110V-88M-33 -52Q-28 -66 -16 -72', '#FFFFFF', 5, 0.75);
  });
}

/** A wall shelf: a white board on round brackets. */
function shelf(a: Art, x: number, y: number, w: number) {
  a.flat(roundRect(x + 10, y + 12, w, 26, 13), '#0B7F80', 0.22);
  for (const side of [0.16, 0.84]) a.flat(neat(`M${x + w * side - 8} ${y + 14}H${x + w * side + 8}V${y + 40}Q${x + w * side} ${y + 50} ${x + w * side - 8} ${y + 40}Z`), a.linear([[0, '#8B5CF6'], [1, '#6938D9']]));
  a.pill(x, y, w, 20, 'snow', { r: 10, gloss: false, shade: 0.2 });
}

/** A microscope that looks to the left. (x, y) is the middle of its foot. */
function microscope(a: Art, x: number, y: number, s: number) {
  a.shadow(x + 10 * s, y + 2, 78 * s, 8 * s, 0.3, '#0B6470');
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.tube('M30 -14C70 -46 66 -118 4 -140', 22, 'snow', { gloss: false });
    a.solid('M-54 0C-60 -14 -48 -24 -32 -24H42C56 -24 62 -12 58 0Z', 'purple', { shade: 0.16 });
    a.ball(-10, -26, 13, 8, 'yellow', { gloss: false });
    a.pill(-46, -66, 104, 13, 'ink', { gloss: false });
    a.dot(-10, -66, 11, 3, '#7DE8DA');
    a.ball(60, -84, 11, 11, 'yellow');
    a.group('rotate(-13 0 -100)', () => {
      a.pill(-9, -98, 18, 24, 'metal', { r: 6, gloss: false });
      a.pill(-9, -204, 18, 34, 'ink', { r: 6, gloss: false });
      a.pill(-16, -182, 32, 92, 'purple', { r: 12 });
      a.flat(roundRect(-16, -128, 32, 9, 2), '#FBBF24');
    });
  });
}

/** Three test tubes in a rack. (x, y) is the middle of its foot. */
function tubeRack(a: Art, x: number, y: number, paints: Paint[]) {
  a.shadow(x + 6, y + 1, 62, 6, 0.3, '#0B6470');
  a.pill(x - 52, y - 12, 104, 13, 'wood', { r: 5, gloss: false });
  paints.forEach((paint, i) => {
    const [cx, r] = [x - 30 + i * 30, hazed(paint)];
    a.flat(roundRect(cx - 9, y - 90, 18, 84, 9), '#F4FFFF', 0.75);
    a.flat(`M${cx - 9} ${y - 50 - i * 9}h18V${y - 15}a9 9 0 0 1 -18 0Z`, a.linear([[0, r.light], [0.4, r.base], [1, r.deep]], 40));
    a.line(`M${cx - 4} ${y - 80}V${y - 24}`, '#FFFFFF', 3, 0.7);
  });
  a.pill(x - 52, y - 62, 104, 12, 'wood', { r: 5, gloss: false });
}

/** A cupboard with a coloured worktop. (x, y) is its upper left corner. */
function cupboard(a: Art, x: number, y: number, w: number, h: number) {
  glow(a, x + w * 0.54, y + h + 4, w * 0.66, 26, '#2F7D98', 0.5);
  a.flat(roundRect(x + 14, y + h - 26, w - 28, 26, 6), '#7C8DCB');
  a.solid(roundRect(x, y + 8, w, h - 22, 20), 'snow', { shade: 0.03 });
  a.pill(x - 12, y - 4, w + 24, 24, 'purple', { r: 12, gloss: false, shade: 0.18 });
}

/** A box with two switches and a lamp. Both switches are on, so the lamp is on. (x, y) is the middle of its foot. */
function logicBox(a: Art, x: number, y: number) {
  const lampX = x + 40;
  a.shadow(x + 8, y + 1, 92, 8, 0.3, '#0B6470');
  glow(a, lampX, y - 108, 92, 92, '#FFF3B0', 0.95);
  a.pill(lampX - 13, y - 86, 26, 20, 'metal', { r: 5, gloss: false });
  a.solid(`M${lampX - 11} ${y - 82}C${lampX - 12} ${y - 92} ${lampX - 29} ${y - 98} ${lampX - 29} ${y - 117}C${lampX - 29} ${y - 135} ${lampX - 16} ${y - 146} ${lampX} ${y - 146}C${lampX + 16} ${y - 146} ${lampX + 29} ${y - 135} ${lampX + 29} ${y - 117}C${lampX + 29} ${y - 98} ${lampX + 12} ${y - 92} ${lampX + 11} ${y - 82}Z`, { light: '#FFFDE8', base: '#FFE88F', deep: '#FBBF24', shade: '#F08C1A' }, { shade: 0.08 });
  a.shine(lampX - 11, y - 130, 8, 4.5, -36, 0.9);
  a.solid(roundRect(x - 78, y - 74, 156, 74, 18), 'coral', { shade: 0.08 });
  a.line(`M${x - 50} ${y - 13}H${lampX}V${y - 58}M${x - 18} ${y - 13}V${y - 20}`, '#FFD2CA', 5);
  for (const sx of [x - 50, x - 18]) {
    a.flat(roundRect(sx - 9, y - 62, 18, 42, 9), RAMPS.coral.shade);
    a.ball(sx, y - 53, 11, 11, 'yellow', { gloss: false });
  }
}

/** A pot with tall leaves, every leaf a One. (x, y) is the middle of its foot. */
function pottedPlant(a: Art, x: number, y: number, s: number) {
  glow(a, x + 14 * s, y, 96 * s, 14 * s, '#2F7D98', 0.5);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    for (const [dx, h, turn, paint] of [[-26, 150, -22, 'forest'], [28, 160, 20, 'forest'], [-12, 196, -9, 'leaf'], [16, 178, 8, 'forest'], [2, 140, 0, 'leaf']] as const) {
      a.group(`translate(${dx} -70) rotate(${turn})`, () => a.solid(`M-15 10C-20 ${-h * 0.4} -16 ${-h * 0.86} 0 ${-h}C16 ${-h * 0.86} 20 ${-h * 0.4} 15 10Z`, paint, {
        shade: 0.16,
        inside: () => a.line(`M0 0V${-h * 0.84}`, hazed(paint).light, 5, 0.6),
      }));
    }
    a.solid('M-52 -84H52L42 -8C40 2 -40 2 -42 -8Z', 'yellow', { shade: 0.1 });
    a.pill(-58, -98, 116, 24, 'yellow', { r: 11 });
  });
}

const lab = background('bg-lab', (a) => {
  const violet: Ramp = { light: '#CDB8FF', base: '#9A72F8', deep: '#7346DE', shade: '#47249E' };

  // Wall
  a.flat('M0 0H1600V640H0Z', a.linear([[0, '#3FC4B8'], [0.4, '#6CDACD'], [1, '#9BECE0']]));
  glow(a, 420, 250, 760, 460, '#E6FFF9', 0.6);
  // Faint wires with round switches: the walls think too
  a.line('M0 180H90V310H250M330 0V120H430M1600 150H1500V330H1350M1240 0V110H1170M640 640V540H700M1010 640V560H930', '#FFFFFF', 7, 0.2);
  specks(a, [[250, 310], [430, 120], [1350, 330], [1170, 110], [700, 540], [930, 560]], 24, '#FFFFFF', 0.28);

  // Windows
  const hill = (x: number, y: number, w: number, color: string) => a.flat(`M${x - w} ${y + 90}C${x - w * 0.5} ${y - 30} ${x + w * 0.4} ${y - 26} ${x + w} ${y + 90}Z`, color);
  porthole(a, 446, 316, 112, () => {
    airBalloon(a, 470, 286, 0.42, ['#CDEEFF', 0.35]);
    hill(400, 390, 170, '#BDE8B4');
  });
  porthole(a, 1154, 316, 112, () => {
    cloudBank(a, 1130, 312, 0.42, '#FFFFFF', '#E3F6FF');
    hill(1200, 386, 180, '#BDE8B4');
  });
  porthole(a, 800, 306, 172, () => {
    cloudBank(a, 740, 290, 0.66, '#FFFFFF', '#E3F6FF');
    cloudBank(a, 900, 232, -0.36, '#FFFFFF', '#DDF3FF');
    hill(900, 414, 230, '#CDEFC0');
    hill(690, 430, 250, '#AEE0A4');
  });

  // Lower wall and floor
  a.flat('M0 520H1600V620H0Z', a.linear([[0, '#4FC9BD'], [1, '#38B3AA']]));
  a.line(Array.from({ length: 33 }, (_, i) => `M${i * 50 + 25} 546V574`).join(''), '#7FE3D7', 22, 0.4);
  a.flat('M0 508H1600V526H0Z', a.linear([[0, '#FFFFFF'], [0.6, '#F1F5FF'], [1, '#C3D3EE']]));
  a.flat('M0 600H1600V900H0Z', a.linear([[0, '#D5E9F2'], [0.3, '#E8F5F9'], [1, '#C9E2EC']]));
  // Tiles run towards a point behind the middle window
  const rows = [611, 634, 668, 716, 786, 900];
  const across = (k: number, y: number) => Math.round(800 + (k * 190 * (y - 470)) / 430);
  let tiles = '';
  rows.slice(0, -1).forEach((y, row) => {
    for (let k = -20; k < 20; k++) {
      if ((k + row) % 2 !== 0) continue;
      const [y0, y1] = [y, rows[row + 1]];
      if (across(k + 1, y0) < 0 || across(k, y0) > 1600) continue;
      tiles += `M${across(k, y0)} ${y0}H${across(k + 1, y0)}L${across(k + 1, y1)} ${y1}H${across(k, y1)}Z`;
    }
  });
  a.flat(tiles, '#FFFFFF', 0.5);
  a.flat('M0 592H1600V612H0Z', a.linear([[0, '#FFFFFF'], [0.5, '#F1F5FF'], [1, '#B4C9E4']]));
  for (const [x, w] of [[600, 190], [960, 280], [1300, 190]] as const) glow(a, x, 730, w, 50, '#FFFFFF', 0.9);

  // A round rug: the stage. Its edge says zero, one, zero, one
  a.dot(800, 810, 452, 82, '#8FB6D8', 0.35);
  a.dot(800, 804, 448, 80, '#C3AEF6');
  a.dot(800, 802, 440, 76, '#D9CBFC');
  a.raw('<ellipse cx="800" cy="802" rx="404" ry="66" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-dasharray="0 34.5 24 34.5" opacity=".7"/>');
  a.dot(800, 802, 368, 56, '#EDE6FF');
  glow(a, 720, 792, 360, 46, '#FFFFFF', 0.65);

  // A glass tube with balls in a pattern. What comes next?
  const soft = (paint: Paint) => hazed(paint, ['#E6FFF9', 0.22]);
  a.line('M-30 58H1630', '#0B7F80', 56, 0.16);
  a.line('M-30 50H1630', '#EFFFFD', 52, 0.6);
  (['purple', 'yellow', 'yellow'] as const).forEach((paint, i) => {
    const balls = Array.from({ length: 13 }, (_, k): Point => [k * 132 + i * 44 + 8, 50]).filter(([x]) => x < 1620);
    const r = soft(paint);
    specks(a, balls, 36, r.deep);
    specks(a, balls.map(([x, y]): Point => [x - 1.5, y - 2]), 32, r.base);
    specks(a, balls.map(([x, y]): Point => [x - 6, y - 7]), 12, r.light, 0.8);
  });
  a.line('M-30 32H1630', '#FFFFFF', 7, 0.8);
  for (const x of [250, 800, 1350]) {
    a.flat(`M${x - 5} 0H${x + 5}V24H${x - 5}Z`, '#C9D6F2');
    a.pill(x - 15, 18, 30, 64, 'snow', { r: 12, gloss: false });
  }

  // On the left: flasks and a microscope
  shelf(a, -30, 236, 320);
  shelf(a, -30, 404, 166);
  flask(a, 56, 236, 0.92, 'pink', 'ball');
  flask(a, 158, 236, 0.8, 'yellow', 'cone');
  flask(a, 234, 236, 0.58, 'purple', 'ball');
  flask(a, 58, 404, 0.94, 'orange', 'cone');
  cupboard(a, -40, 520, 330, 226);
  for (const x of [16, 158]) {
    a.flat(roundRect(x, 562, 110, 140, 18), '#DDE5FA');
    a.flat(roundRect(x, 562, 110, 136, 18), '#F8FAFF');
    a.ball(x + 92, 630, 9, 9, 'purple');
  }
  tubeRack(a, 58, 518, ['pink', 'yellow', 'turquoise']);
  microscope(a, 216, 518, 0.98);

  // On the right: puzzles, and a board where one shape is missing
  shelf(a, 1310, 236, 320);
  shelf(a, 1476, 404, 160);
  a.shadow(1410, 237, 66, 6, 0.3, '#0B6470');
  a.solid('M1361 236Q1352 236 1352 227V169Q1352 160 1361 160H1376C1370 146 1378 134 1391 134C1404 134 1412 146 1406 160H1421Q1430 160 1430 169V184C1444 178 1456 186 1456 199C1456 212 1444 220 1430 214V227Q1430 236 1421 236Z', 'yellow', { shade: 0.08 });
  a.shine(1366, 172, 9, 4, -36, 0.6);
  a.ring(1512, 198, 34, 38, 20, 'coral');
  a.pill(1562, 160, 27, 76, violet);
  a.solid(roundRect(1496, 344, 58, 60, 10), 'pink', { shade: 0.08 });
  a.solid(roundRect(1558, 344, 58, 60, 10), 'yellow', { shade: 0.08 });
  a.solid('M1526 344L1553 296C1555 292 1559 292 1561 296L1588 344Z', violet, { shade: 0.08 });
  cupboard(a, 1310, 520, 330, 226);
  a.flat(roundRect(1334, 560, 260, 140, 20), '#DDE5FA');
  a.flat(roundRect(1334, 560, 260, 136, 20), '#F8FAFF');
  a.ball(1384, 628, 27, 27, 'yellow');
  a.solid(roundRect(1440, 602, 52, 52, 10), 'coral', { shade: 0.08 });
  a.flat('M1521 654C1514 654 1511 649 1515 643L1541 600C1544 595 1548 595 1551 600L1577 643C1581 649 1578 654 1571 654Z', '#8391C6');
  a.flat('M1529 654C1523 654 1521 650 1524 646L1547 608C1549 605 1552 605 1554 608L1577 646C1580 651 1577 654 1571 654Z', '#B4C0E4');
  logicBox(a, 1396, 518);

  // The missing shape lies on the floor
  a.shadow(1268, 850, 62, 12, 0.34, '#2F7D98');
  a.solid('M1222 850C1212 850 1208 843 1213 835L1250 772C1254 765 1262 765 1266 772L1303 835C1308 843 1304 850 1294 850Z', violet, { shade: 0.09 });
  a.shine(1246, 800, 5, 14, 30, 0.6);
  pottedPlant(a, 70, 884, 1.1);
  a.shadow(1530, 884, 130, 16, 0.34, '#2F7D98');
  a.solid('M1440 876V806C1440 742 1580 742 1580 806V876Q1580 884 1572 884H1554Q1546 884 1546 876V812C1546 786 1474 786 1474 812V876Q1474 884 1466 884H1448Q1440 884 1440 876Z', 'coral', { shade: 0.06 });
  a.shine(1462, 786, 14, 6, -46, 0.6);
  a.ball(1570, 862, 34, 34, 'yellow');
});

/* ---------- Code Planet ---------- */

/** A crater: a bright rim, a dark hollow and light on the far wall. */
function crater(a: Art, x: number, y: number, rx: number, r: Ramp) {
  const ry = rx * 0.24;
  a.dot(x, y, rx, ry, r.light, 0.75);
  a.dot(x + rx * 0.03, y + ry * 0.12, rx * 0.93, ry * 0.88, r.shade);
  a.dot(x + rx * 0.08, y + ry * 0.36, rx * 0.8, ry * 0.6, r.deep);
}

/** A crystal cluster that shines from inside. Each crystal has a bright, a middle and a dark side. (x, y) is its foot. */
function crystals(a: Art, x: number, y: number, s: number, r: Ramp) {
  glow(a, x, y - 40 * s, 170 * s, 130 * s, r.base, 0.5);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    for (const [dx, h, w, turn] of [[-40, 92, 34, -22], [44, 104, 36, 20], [-14, 168, 44, -6], [22, 128, 38, 9]] as const) {
      a.group(`translate(${dx} 0) rotate(${turn})`, () => {
        const half = w / 2;
        const neck = -h + half * 1.25;
        const left = `M${-half} 4V${neck}Q${-half} ${neck - 5} ${-half + 3} ${neck - 9}L-4 ${-h + 4}Q-2 ${-h + 1} 1 ${-h + 1}`;
        a.flat(`${left}Q3 ${-h + 1} 5 ${-h + 4}L${half - 3} ${neck - 9}Q${half} ${neck - 5} ${half} ${neck}V4Z`, a.linear([[0, mix(r.base, r.light, 0.35)], [0.5, r.base], [1, r.deep]]));
        a.flat(`M${half * 0.42} 4V${neck + 5}L${half - 3} ${neck - 9}Q${half} ${neck - 5} ${half} ${neck}V4Z`, r.deep, 0.5);
        a.flat(`${left}L${-half * 0.16} ${neck + 8}V4Z`, a.linear([[0, '#FFFFFF'], [0.35, r.light], [1, r.base]]), 0.9);
      });
    }
  });
}

/** A rocket at rest. (x, y) is the middle of its foot. */
function rocketShip(a: Art, x: number, y: number, s: number, haze: Haze) {
  const [snow, coral, yellow] = [hazed('snow', haze), hazed('coral', haze), hazed('yellow', haze)];
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.solid('M-13 -20H13L17 -4H-17Z', hazed('metal', haze), { shade: 0.2 });
    a.solid('M-24 -78C-50 -58 -56 -28 -52 4L-20 -22Z', coral, { shade: 0.12 });
    a.solid('M24 -78C50 -58 56 -28 52 4L20 -22Z', coral, { shade: 0.12 });
    a.solid('M0 -172C30 -142 38 -78 26 -16H-26C-38 -78 -30 -142 0 -172Z', snow, {
      shade: 0.12,
      inside: () => {
        a.flat('M-40 -128Q0 -118 40 -128V-180H-40Z', a.linear([[0, coral.light], [0.35, coral.base], [1, coral.deep]], 0));
        a.flat('M-40 -36H40V-10H-40Z', a.linear([[0, coral.base], [1, coral.deep]], 0));
      },
    });
    a.ball(0, -90, 17, 17, yellow, { gloss: false });
    a.ball(0, -90, 11.5, 11.5, 'ink', { gloss: true });
    a.pill(-4, -44, 8, 46, coral, { r: 4, gloss: false });
    a.shine(-18, -112, 3.5, 13, 8, 0.8);
  });
}

/** A round home with a lit window. (x, y) is the middle of its foot. */
function domeHome(a: Art, x: number, y: number, s: number, haze: Haze) {
  const [snow, blue] = [hazed('snow', haze), hazed('turquoise', haze)];
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.line('M34 -58V-108', snow.deep, 5);
    a.dot(34, -110, 14, 14, a.radial([[0, '#FF9FB0', 0.9], [1, '#FF6B6B', 0]]));
    a.dot(34, -110, 5, 5, '#FF8F8F');
    a.solid('M-70 0C-70 -98 70 -98 70 0Z', snow, { shade: 0.09 });
    a.pill(46, -38, 62, 38, snow, { r: 17, gloss: false });
    a.flat('M74 -6V-18C74 -32 98 -32 98 -18V-6Z', blue.deep);
    a.flat('M78 -6V-17C78 -27 94 -27 94 -17V-6Z', blue.light);
    a.pill(-78, -10, 194, 14, blue, { gloss: false });
    a.ball(-18, -42, 17, 17, blue, { gloss: false });
    a.dot(-18, -42, 12, 12, a.radial([[0, '#FFFBE0'], [1, '#FFD766']]));
    a.shine(-44, -52, 10, 5, -52, 0.8);
  });
}

/** A planet with bands and a ring around it. */
function ringedPlanet(a: Art, x: number, y: number, r: number, planet: Ramp, ring: Ramp, turn: number) {
  const halfRing = (sweep: 0 | 1) => {
    const arc = (k: number) => `M${round(-r * k)} 0A${round(r * k)} ${round(r * k * 0.27)} 0 0 ${sweep} ${round(r * k)} 0`;
    a.raw(`<path d="${arc(1.82)}" fill="none" stroke="${a.linear([[0, ring.light], [0.45, ring.base], [1, ring.deep]], 0)}" stroke-width="${round(r * 0.17)}" stroke-linecap="round"/>`);
    a.raw(`<path d="${arc(1.5)}" fill="none" stroke="${mix(ring.light, '#2F3F9A', 0.34)}" stroke-width="${round(r * 0.08)}" stroke-linecap="round"/>`);
  };
  glow(a, x, y, r * 2.2, r * 2, planet.base, 0.45);
  a.group(`translate(${x} ${y}) rotate(${turn})`, () => {
    halfRing(1);
    a.ball(0, 0, r, r, planet, {
      gloss: false,
      shade: 0.09,
      inside: () => {
        const band = (dy: number) => `M${-r} ${round(dy * r)}Q0 ${round((dy + 0.2) * r)} ${r} ${round(dy * r)}`;
        a.line(band(-0.58), planet.light, r * 0.13, 0.4);
        a.line(band(-0.2), planet.deep, r * 0.1, 0.4);
        a.line(band(0.46), planet.deep, r * 0.17, 0.4);
        a.line(band(0.16), planet.shade, r * 0.12, 0.35);
      },
    });
    halfRing(0);
  });
  a.shine(x - r * 0.42, y - r * 0.52, r * 0.2, r * 0.1, -36, 0.6);
}

/** One step of a program on the ground: a glowing tile seen from above. `turn` points its arrow. */
function glowTile(a: Art, col: number, top: number, bottom: number, paint: Ramp, turn?: number) {
  const across = (k: number, y: number) => 800 + (k * 168 * (y - 440)) / 446;
  const gap = 0.06;
  const quad = (dy: number): string => {
    const [x0, x1, x2, x3] = [across(col + gap, top), across(col + 1 - gap, top), across(col + 1 - gap, bottom), across(col + gap, bottom)];
    return neat(polygon([[x0, top + dy], [x1, top + dy], [x2, bottom + dy], [x3, bottom + dy]], 0.2));
  };
  const [x, y, h] = [across(col + 0.5, (top + bottom) / 2), (top + bottom) / 2, bottom - top];
  glow(a, x, y + h * 0.1, h * 2.7, h * 1.15, paint.base, 0.6);
  a.flat(quad(h * 0.17), paint.shade);
  a.flat(quad(0), a.linear([[0, paint.light], [0.5, paint.base], [1, mix(paint.base, paint.deep, 0.35)]], 50));
  a.group(`translate(${round(x)} ${round(y)}) scale(${round(h / 5) / 10} ${round(h / 11) / 10})`, () => {
    if (turn === undefined) a.raw('<circle r="14" fill="none" stroke="#fff" stroke-width="9" opacity=".85"/>');
    else a.group(`rotate(${turn})`, () => a.line('M-15 9L0 -9L15 9', '#FFFFFF', 9, 0.85));
  });
}

/** A small satellite with two wings. (x, y) is its middle. */
function satellite(a: Art, x: number, y: number, s: number, haze: Haze) {
  const [metal, panel] = [hazed('metal', haze), hazed('blue', haze)];
  a.group(`translate(${x} ${y}) rotate(-24) scale(${s})`, () => {
    a.line('M-60 0H60', metal.deep, 5);
    for (const side of [-1, 1]) {
      a.solid(roundRect(side * 52 - 24, -17, 48, 34, 7), panel, { shade: 0.08 });
      a.line(`M${side * 52 - 8} -15V15M${side * 52 + 8} -15V15M${side * 52 - 22} 0H${side * 52 + 22}`, panel.light, 2, 0.6);
    }
    a.line('M0 -20V-36', metal.deep, 4);
    a.dot(0, -39, 11, 11, a.radial([[0, '#FFE08A', 0.9], [1, '#FFE08A', 0]]));
    a.dot(0, -39, 4, 4, '#FFE9A8');
    a.pill(-15, -24, 30, 48, hazed('snow', haze), { r: 12 });
    a.flat(roundRect(-15, 2, 30, 8, 2), hazed('coral', haze).base);
  });
}

const space = background('bg-space', (a) => {
  const soil: Ramp = { light: '#A893FF', base: '#6F55DC', deep: '#4B38AE', shade: '#2D2180' };

  // Sky
  a.flat('M0 0H1600V720H0Z', a.linear([[0, '#130E42'], [0.35, '#281C74'], [0.65, '#4A319F'], [0.86, '#7B52C4']]));
  a.group('rotate(-16 800 300)', () => {
    glow(a, 420, 330, 520, 170, '#B44BD0', 0.42);
    glow(a, 860, 280, 560, 150, '#6D5BF0', 0.55);
    glow(a, 1240, 300, 480, 150, '#1FA9C9', 0.42);
    glow(a, 700, 390, 330, 80, '#F08BD8', 0.26);
    glow(a, 1080, 220, 300, 70, '#59D6E0', 0.24);
  });
  const roll = dice(77);
  /** Stars everywhere, except in front of the pale giant on the horizon and the satellite. */
  const field = (count: number, top: number, bottom: number) =>
    Array.from({ length: count }, (): Point => [roll(4, 1596), roll(top, bottom)]).filter(([x, y]) => Math.hypot(x - 800, y - 604) > 204 && Math.hypot(x - 478, y - 104) > 56);
  specks(a, field(110, 4, 560), 2.4, '#D9D2FF', 0.75);
  specks(a, field(34, 4, 520), 4, '#FFFFFF', 0.85);
  specks(a, field(12, 4, 420), 5.5, '#FFE9B0', 0.9);
  for (const [x, y, r] of [[96, 92, 15], [372, 60, 10], [560, 208, 8], [1096, 74, 12], [1520, 372, 11], [884, 54, 8], [66, 420, 9], [1186, 420, 7]] as const) {
    glow(a, x, y, r * 2.6, r * 2.6, '#CFC6FF', 0.55);
    a.flat(star(x, y, r, r * 0.24, 4, -90, 0.12), '#FFFFFF', 0.95);
  }

  // Planets
  ringedPlanet(a, 1330, 196, 88, RAMPS.turquoise, RAMPS.yellow, -18);
  glow(a, 236, 214, 120, 120, '#FF8FBC', 0.4);
  a.ball(236, 214, 50, 50, 'pink', {
    gloss: false,
    shade: 0.09,
    inside: () => {
      for (const [x, y, r] of [[256, 230, 12], [222, 240, 8], [262, 196, 7], [214, 202, 6]] as const) a.dot(x, y, r, r * 0.86, RAMPS.pink.deep, 0.5);
    },
  });
  a.shine(216, 190, 9, 5, -36, 0.7);
  a.ball(716, 116, 25, 25, { light: '#E9E2FF', base: '#BBA9F5', deep: '#8069D6', shade: '#5A45AE' }, { gloss: false, shade: 0.1, inside: () => { a.dot(724, 124, 6, 5, '#8069D6', 0.5); a.dot(708, 110, 4, 3.4, '#8069D6', 0.45); } });
  satellite(a, 478, 104, 0.62, ['#2A1E78', 0.16]);
  // A pale giant rises behind the horizon
  a.dot(800, 604, 196, 196, a.linear([[0, '#C9BBFF', 0.5], [0.42, '#9A80F0', 0.16], [0.5, '#9A80F0', 0]]));
  a.dot(740, 500, 40, 26, '#4A319F', 0.16);
  a.dot(866, 470, 24, 15, '#4A319F', 0.16);

  // The horizon with its thin glowing air
  a.dot(800, 6766, 6242, 6242, a.radial([[0.99, '#6FEDE4', 0.62], [1, '#6FEDE4', 0]]));
  land(a, [[-10, 639], [200, 615], [400, 599], [600, 589], [800, 586], [1000, 589], [1200, 599], [1400, 615], [1610, 639]], 760, [[0, '#7D68E4'], [1, '#4F3BB4']], { color: '#A9FFF3', width: 9, opacity: 0.75 });
  a.flat('M-10 700V650C30 590 84 574 116 612C140 572 210 568 236 622C270 612 330 632 400 700Z', a.linear([[0, '#8C78EC'], [1, '#5B46C2']]));
  a.flat('M1300 700C1350 612 1410 604 1436 628C1452 584 1530 572 1562 618C1580 604 1600 606 1610 610V700Z', a.linear([[0, '#8C78EC'], [1, '#5B46C2']]));
  for (const [x, y, r] of [[640, 624, 46], [930, 616, 30], [1040, 640, 40]] as const) crater(a, x, y, r, { ...soil, shade: '#46339F' });

  const dusk: Haze = ['#7D68E4', 0.16];
  a.dot(1298, 682, 92, 17, '#3E2D98', 0.6);
  a.dot(1296, 676, 86, 15, '#A9FFF3');
  a.dot(1296, 678, 78, 12.5, '#5F4BCB');
  land(a, [[-10, 676], [180, 660], [420, 684], [700, 698], [960, 692], [1220, 700], [1440, 695], [1610, 668]], 800, [[0, '#8570EA'], [1, '#5643C0']], { color: '#C4B8FF', width: 8, opacity: 0.7 });
  domeHome(a, 306, 688, 0.86, dusk);
  rocketShip(a, 1296, 678, 0.92, dusk);
  const [mint, gold]: Ramp[] = [{ light: '#D3FFF8', base: '#58E8D9', deep: '#159C9C', shade: '#11707F' }, { light: '#FFF6C9', base: '#FFD658', deep: '#E8931F', shade: '#A8580F' }];
  for (const col of [3, 2, 1]) glowTile(a, col, 702, 724, mint, 90);
  glowTile(a, 0, 702, 724, gold, 90);
  crater(a, 560, 716, 52, soil);
  crater(a, 1450, 712, 58, soil);

  // The level ground in front
  land(a, [[-10, 730], [260, 742], [560, 750], [900, 748], [1200, 738], [1420, 744], [1610, 730]], 900, [[0, '#9A85F8'], [0.42, '#6E56DA'], [1, '#392A93']], { color: '#D5CBFF', width: 10, opacity: 0.75 }, () => glow(a, 640, 764, 620, 60, '#D9CCFF', 0.55));
  crater(a, 196, 790, 74, soil);
  crater(a, 1330, 800, 62, soil);
  crater(a, 420, 778, 30, soil);
  glowTile(a, 0, 756, 784, mint, 0);
  glowTile(a, 0, 796, 830, mint, 0);
  glowTile(a, 0, 842, 886, gold, 0);
  for (const col of [-1, -2]) glowTile(a, col, 842, 886, mint, 90);
  glowTile(a, -3, 842, 886, gold);

  // Crystals and stones in the corners
  crystals(a, 74, 912, 1.24, { light: '#C8FFF6', base: '#3FD9CB', deep: '#14878F', shade: '#0B6470' });
  crystals(a, 196, 910, 0.66, RAMPS.pink);
  crystals(a, 1524, 912, 1.2, RAMPS.pink);
  crystals(a, 1408, 910, 0.62, { light: '#C8FFF6', base: '#3FD9CB', deep: '#14878F', shade: '#0B6470' });
  boulder(a, 136, 908, 96, 40, soil);
  boulder(a, 1466, 908, 90, 44, soil);
});

/* ---------- Science Valley ---------- */

/** A mountain with a sunny and a shaded side. (x, y) is the middle of its foot, `melt` the depth of the four snow tongues. */
function mountain(a: Art, x: number, y: number, w: number, h: number, r: Ramp, foot: string, haze: Haze, melt: readonly [number, number, number, number]) {
  const at = (px: number, py: number) => `${Math.round(x + px * w)} ${Math.round(y - py * h)}`;
  const d = `M${at(-0.5, 0)}C${at(-0.34, 0.2)} ${at(-0.2, 0.74)} ${at(-0.06, 0.95)}Q${at(-0.01, 1.03)} ${at(0.05, 0.95)}C${at(0.18, 0.74)} ${at(0.32, 0.24)} ${at(0.5, 0)}Z`;
  const crest = `M${at(0, 1.02)}C${at(0.05, 0.86)} ${at(-0.02, 0.78)} ${at(0.03, melt[2] + 0.02)}`;
  const [m0, m1, m2, m3] = melt;
  a.flat(d, a.linear([[0, r.light], [0.5, r.base], [1, foot]]));
  a.clip(d, () => {
    a.flat(`M${at(0, 1.02)}C${at(0.05, 0.84)} ${at(-0.03, 0.7)} ${at(0.04, 0.56)}C${at(0.1, 0.42)} ${at(0, 0.3)} ${at(0.09, 0)}H${Math.round(x + w * 0.6)}V${Math.round(y - h * 1.1)}Z`, a.linear([[0, r.deep, 0.85], [0.55, r.deep, 0.4], [1, r.deep, 0]]));
    const right = `C${at(0.05, m2 + 0.05)} ${at(0.07, m2 + 0.05)} ${at(0.09, m2 + 0.02)}C${at(0.13, m2 - 0.02)} ${at(0.14, m3 - 0.02)} ${at(0.26, m3)}V${Math.round(y - h * 1.1)}Z`;
    a.flat(`M${at(-0.32, 1.1)}V${Math.round(y - h * 0.56)}C${at(-0.18, m0 - 0.1)} ${at(-0.15, m0 + 0.04)} ${at(-0.1, m0)}C${at(-0.06, m0 - 0.03)} ${at(-0.06, m1 - 0.02)} ${at(-0.01, m1)}C${at(0.02, m1 + 0.02)} ${at(0.02, m2)} ${at(0.03, m2 + 0.02)}${right}`, mix('#FFFFFF', haze[0], haze[1] * 0.5));
    a.flat(crest + right, mix('#C9DCF6', haze[0], haze[1]));
  });
}

/** A fir tree of three soft tiers. (x, y) is its foot. */
function fir(a: Art, x: number, y: number, s: number, r: Ramp, bark: Ramp) {
  glow(a, x + 16 * s, y, 74 * s, 11 * s, '#0F6A4E', 0.3);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.flat('M-9 -50H9L12 0Q0 5 -12 0Z', a.linear([[0, bark.base], [1, bark.deep]], 0));
    for (const [top, foot, half] of [[-134, -30, 58], [-178, -86, 47], [-216, -136, 34]] as const) {
      lump(a, `M0 ${top}C8 ${top} ${half * 0.6} ${foot - 34} ${half} ${foot - 6}C${half + 4} ${foot + 2} ${half * 0.5} ${foot + 9} 0 ${foot + 9}C${-half * 0.5} ${foot + 9} ${-half - 4} ${foot + 2} ${-half} ${foot - 6}C${-half * 0.6} ${foot - 34} -8 ${top} 0 ${top}Z`, [-half * 0.35, top * 0.45 + foot * 0.55], r, 0.9);
    }
  });
}

/** An observatory: half a Zero on a One. The telescope looks at the morning moon. (x, y) is its foot. */
function observatory(a: Art, x: number, y: number, s: number, haze: Haze) {
  const [snow, metal, coral] = [hazed('snow', haze), hazed('metal', haze), hazed('orange', haze)];
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.solid('M-54 -58C-58 -134 58 -134 54 -58Z', { ...snow, base: mix(snow.base, metal.base, 0.12) }, {
      shade: 0.1,
      inside: () => a.flat('M4 -50C0 -84 8 -108 24 -122L46 -112C32 -96 27 -76 28 -50Z', hazed('ink', haze).base),
    });
    a.group('translate(13 -70) rotate(-54)', () => {
      a.pill(0, -8, 56, 16, 'metal', { r: 5, gloss: false });
      a.pill(48, -11, 16, 22, coral, { r: 6, gloss: false });
    });
    a.flat('M4 -50C2 -64 3 -72 5 -80L28 -70C28 -62 28 -56 28 -50Z', hazed('ink', haze).base);
    a.solid('M-46 0V-54H46V0Z', snow, { shade: 0.1 });
    a.pill(-60, -66, 120, 15, metal, { gloss: false });
    a.flat('M-10 0V-22C-10 -35 10 -35 10 -22V0Z', coral.base);
    a.flat(roundRect(-35, -38, 14, 19, 7) + roundRect(21, -38, 14, 19, 7), '#FFE28A');
  });
}

/** A striped wind sock on a tall pole. (x, y) is its foot. */
function windSock(a: Art, x: number, y: number, h: number) {
  glow(a, x + 16, y, 60, 9, '#0F6A4E', 0.4);
  a.pill(x - 5, y - h, 10, h + 2, 'snow', { r: 5, gloss: false });
  a.group(`translate(${x + 4} ${y - h + 18})`, () => {
    a.solid('M4 -20C48 -20 92 -12 128 8C134 12 132 22 126 24C88 34 48 30 4 22Z', 'orange', {
      shade: 0.12,
      inside: () => a.flat('M30 -24L52 -22L54 36L32 34ZM76 -20L98 -12L96 36L78 38Z', '#FFFDF2', 0.95),
    });
    a.dot(4, 1, 7, 21, RAMPS.orange.shade);
    a.dot(5, 1, 4.6, 17, '#7A2F18');
  });
  a.ball(x, y - h - 4, 9, 9, 'yellow', { gloss: false });
}

/** A magnifying glass in the grass: a Zero and a One. (x, y) is the middle of the lens. */
function magnifier(a: Art, x: number, y: number, r: number, inside: () => void) {
  a.group(`translate(${x} ${y})`, () => {
    a.group('rotate(48)', () => {
      a.pill(r + 6, -9, 26, 18, 'metal', { r: 4, gloss: false });
      a.pill(r + 24, -14, 92, 28, 'orange', { r: 13 });
    });
    a.clip(`M${-r} 0a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`, () => {
      a.dot(0, 0, r, r, a.linear([[0, '#DDF7FF'], [1, '#BDEBC0']]));
      inside();
      a.dot(-r * 0.36, -r * 0.42, r * 0.34, r * 0.16, '#FFFFFF', 0.8, -40);
    });
    a.ring(0, 0, r + 10, r + 10, 15, 'metal');
  });
}

/** A cliff with a waterfall. (x, y) is the middle of the pool below it. */
function waterfall(a: Art, x: number, y: number, rock: Ramp, leaf: Ramp) {
  const cliff = `M${x - 118} ${y + 8}C${x - 122} ${y - 40} ${x - 104} ${y - 70} ${x - 112} ${y - 112}C${x - 116} ${y - 150} ${x - 96} ${y - 176} ${x - 64} ${y - 186}H${x + 420}V${y + 60}H${x + 70}L${x - 90} ${y + 26}Z`;
  a.solid(cliff, rock, {
    shade: 0.03,
    inside: () => {
      a.line(`M${x - 116} ${y - 50}C${x - 90} ${y - 58} ${x - 70} ${y - 46} ${x - 44} ${y - 54}M${x - 112} ${y - 118}C${x - 90} ${y - 112} ${x - 74} ${y - 122} ${x - 46} ${y - 116}M${x + 50} ${y - 70}C${x + 90} ${y - 80} ${x + 120} ${y - 62} ${x + 180} ${y - 74}M${x + 48} ${y - 132}C${x + 90} ${y - 126} ${x + 130} ${y - 138} ${x + 190} ${y - 128}`, rock.deep, 6, 0.4);
      a.flat(`M${x + 36} ${y - 190}H${x + 74}C${x + 60} ${y - 120} ${x + 70} ${y - 60} ${x + 52} ${y + 10}H${x + 36}Z`, rock.shade, 0.3);
    },
  });
  // Falling water with light and dark threads
  const fall = `M${x - 40} ${y - 196}H${x + 38}C${x + 46} ${y - 150} ${x + 40} ${y - 60} ${x + 50} ${y + 6}H${x - 50}C${x - 38} ${y - 60} ${x - 46} ${y - 150} ${x - 40} ${y - 196}Z`;
  a.flat(fall, a.linear([[0, '#C9F3FF'], [0.4, '#8FDDF6'], [1, '#D6F8FF']]));
  a.line(`M${x - 28} ${y - 188}C${x - 25} ${y - 130} ${x - 32} ${y - 90} ${x - 34} ${y - 30}M${x + 2} ${y - 176}V${y - 84}M${x + 27} ${y - 186}C${x + 30} ${y - 130} ${x + 28} ${y - 80} ${x + 35} ${y - 24}`, '#FFFFFF', 7, 0.8);
  a.line(`M${x - 14} ${y - 180}V${y - 120}M${x + 14} ${y - 140}V${y - 40}M${x - 12} ${y - 86}V${y - 30}M${x + 21} ${y - 184}V${y - 160}`, '#FFFFFF', 4, 0.6);
  a.line(`M${x - 20} ${y - 150}V${y - 104}M${x + 8} ${y - 110}V${y - 56}M${x - 24} ${y - 70}V${y - 40}`, '#4DB8E4', 5, 0.45);
  // Grass on both sides of the lip
  a.solid(`M${x - 132} ${y - 142}C${x - 136} ${y - 190} ${x - 92} ${y - 212} ${x - 36} ${y - 206}C${x - 30} ${y - 196} ${x - 34} ${y - 172} ${x - 46} ${y - 168}C${x - 58} ${y - 166} ${x - 62} ${y - 178} ${x - 70} ${y - 172}C${x - 80} ${y - 150} ${x - 96} ${y - 154} ${x - 102} ${y - 164}C${x - 110} ${y - 160} ${x - 114} ${y - 138} ${x - 132} ${y - 142}Z`, leaf, { shade: 0.12 });
  a.solid(`M${x + 34} ${y - 206}C${x + 120} ${y - 220} ${x + 250} ${y - 214} ${x + 420} ${y - 232}V${y - 150}H${x + 316}C${x + 300} ${y - 150} ${x + 296} ${y - 160} ${x + 284} ${y - 168}C${x + 262} ${y - 176} ${x + 250} ${y - 144} ${x + 226} ${y - 148}C${x + 204} ${y - 152} ${x + 206} ${y - 174} ${x + 184} ${y - 172}C${x + 160} ${y - 170} ${x + 160} ${y - 146} ${x + 136} ${y - 150}C${x + 114} ${y - 154} ${x + 118} ${y - 176} ${x + 98} ${y - 174}C${x + 80} ${y - 172} ${x + 72} ${y - 152} ${x + 54} ${y - 160}C${x + 38} ${y - 166} ${x + 32} ${y - 190} ${x + 34} ${y - 206}Z`, leaf, { shade: 0.1 });
}

const valley = background('bg-valley', (a) => {
  const dawn = '#EAF8FF';

  // Sky and distant mountains
  a.flat('M0 0H1600V640H0Z', a.linear([[0, '#74C6F8'], [0.34, '#B3E3FD'], [0.62, '#E6F7FF'], [0.8, '#FFFAE6']]));
  glow(a, 366, 286, 700, 460, '#FFFFFF', 0.85);
  glow(a, 366, 286, 210, 210, '#FFF0A8', 0.95);
  a.ball(366, 286, 48, 48, { light: '#FFF6C4', base: '#FFDB6E', deep: '#FFB84A', shade: '#F08C1A' }, { gloss: false, shade: 0.05 });
  cumulus(a, 1130, 156, 0.62, ['#9ADAFF', 0.16], true);
  cumulus(a, 640, 118, 0.46, ['#9ADAFF', 0.22]);
  a.dot(884, 214, 27, 27, a.radial([[0, '#FFFFFF', 0.85], [1, '#FFFFFF', 0.4]], 0.34, 0.3, 0.8));
  a.dot(892, 222, 6, 5, '#A9D9F5', 0.6);
  a.dot(876, 206, 4, 3.4, '#A9D9F5', 0.55);
  const far: Ramp = { light: '#C4E9F4', base: '#B0DFEE', deep: '#8FC9E4', shade: '#7DB9DA' };
  mountain(a, 540, 570, 420, 190, far, '#F1FBEF', [dawn, 0.5], [0.72, 0.6, 0.66, 0.6]);
  mountain(a, 1030, 570, 520, 258, far, '#F1FBEF', [dawn, 0.5], [0.66, 0.7, 0.58, 0.66]);
  mountain(a, 742, 580, 470, 236, { ...far, light: '#A9DDEA', base: '#98D2E0', deep: '#7DBEDB' }, '#E6F8EA', [dawn, 0.36], [0.78, 0.7, 0.76, 0.72]);
  const near: Ramp = { light: '#A3DCEB', base: '#74C6D2', deep: '#3E9DBD', shade: '#2C7FA3' };
  mountain(a, 170, 650, 760, 490, near, '#C5EDD4', [dawn, 0.1], [0.7, 0.58, 0.66, 0.6]);
  mountain(a, 1450, 650, 800, 540, near, '#C5EDD4', [dawn, 0.1], [0.62, 0.7, 0.6, 0.68]);
  a.flat('M0 470H1600V640H0Z', a.linear([[0, '#FFFFFF', 0], [0.7, '#F6FFF6', 0.8], [1, '#F6FFF6', 0.9]]));

  // The hill of the observatory
  const mild: Haze = ['#E9FBEF', 0.3];
  land(a, [[-10, 560], [200, 572], [430, 556], [600, 518], [700, 506], [810, 524], [980, 570], [1200, 580], [1610, 560]], 760, [[0, '#CDEFB4'], [1, '#9BD894']], { color: '#F4FFD8', width: 8 });
  for (const [x, y, s] of [[470, 566, 0.34], [508, 556, 0.42], [548, 550, 0.32], [884, 562, 0.36], [920, 574, 0.44]] as const) fir(a, x, y, s, hazed('forest', ['#D8F3E4', 0.5]), hazed('bark', ['#D8F3E4', 0.5]));
  a.flat('M694 512H706C716 532 756 540 758 564C760 588 716 600 744 648H716C690 604 728 588 728 566C728 546 700 536 694 512Z', '#FFF6DC', 0.95);
  observatory(a, 700, 513, 1, mild);

  // The waterfall and the river
  const rock: Ramp = { light: '#FFF1D8', base: '#E9CDA6', deep: '#C49A7C', shade: '#96706A' };
  const pines: Ramp = { ...RAMPS.forest, light: '#8EDC96' };
  for (const [x, y, s] of [[1396, 402, 0.62], [1452, 396, 0.8], [1540, 392, 0.72]] as const) fir(a, x, y, s, hazed(pines, [dawn, 0.26]), hazed('bark', [dawn, 0.26]));
  waterfall(a, 1236, 604, hazed(rock, ['#E2F5F6', 0.2]), hazed('leaf', ['#E2F5F6', 0.14]));
  // A faint rainbow stands in the spray
  a.group('translate(1130 640)', () => {
    [['#FF8FA3', 128], ['#FFC46B', 118], ['#FFF08A', 108], ['#8FE39A', 98], ['#86CFFF', 88], ['#C3A8FF', 78]].forEach(([color, r]) => a.raw(`<path d="M-${r} 0A${r} ${r} 0 0 1 ${r} 0" fill="none" stroke="${a.linear([[0, String(color), 0.5], [0.45, String(color), 0.36], [1, String(color), 0]])}" stroke-width="10.6"/>`));
  });
  const river = 'M-10 690C200 684 420 676 560 664C720 650 860 636 1000 620C1080 610 1130 600 1180 596C1240 588 1320 590 1344 608C1360 626 1330 646 1280 650C1180 658 1080 652 980 662C860 676 760 694 640 708C480 724 240 734 -10 744Z';
  a.line(river, '#F6E6C2', 13);
  a.flat(river, a.linear([[0, '#A6E9F2'], [0.4, '#5CC9E4'], [1, '#3AAFD6']]));
  a.flat('M1100 632q30 -5 60 0q-30 -2 -60 0ZM980 642q44 -6 88 0q-44 -2 -88 0ZM860 654q40 -6 80 0q-40 -2 -80 0ZM610 690q50 -7 100 0q-50 -2 -100 0ZM460 690q46 -7 92 0q-46 -2 -92 0ZM280 706q50 -7 100 0q-50 -2 -100 0ZM90 712q40 -6 80 0q-40 -2 -80 0ZM700 668q26 -4 52 0q-26 -2 -52 0Z', '#FFFFFF', 0.75);
  // Foam at the foot of the fall
  a.dot(1236, 612, 96, 15, '#FFFFFF', 0.55);
  cloudBank(a, 1222, 618, 0.3, '#FFFFFF', '#E9FBFF');
  cloudBank(a, 1262, 620, -0.24, '#FFFFFF', '#E9FBFF');
  glow(a, 1236, 584, 150, 74, '#FFFFFF', 0.75);
  // The far bank on the right hides the foot of the cliff
  a.flat('M1270 674C1316 640 1400 616 1620 604V760H1200Z', a.linear([[0, '#BAE6A8'], [1, '#9BD894']]));
  boulder(a, 1350, 652, 78, 44, hazed(rock, ['#E2F5F6', 0.1]), 0.05);
  boulder(a, 1296, 664, 46, 24, hazed(rock, ['#E2F5F6', 0.1]));
  // Stepping stones over the river
  for (const [x, y, w, wet] of [[742, 655, 32, '#2C8DB8'], [754, 667, 38, '#2C8DB8'], [770, 681, 44, '#2C8DB8'], [792, 700, 54, '#3E9A5E']] as const) {
    a.dot(x + 2, y + 3, w * 0.62, w * 0.2, wet, 0.5);
    bead(a, x, y, w / 2, w * 0.19, rock);
  }

  // The level meadow in front
  const dew: Haze = [dawn, 0.12];
  for (const [x, y, s] of [[372, 662, 0.72], [290, 675, 0.92]] as const) fir(a, x, y, s, hazed(pines, dew), hazed('bark', dew));
  land(a, [[-10, 716], [220, 730], [480, 728], [760, 720], [1040, 706], [1330, 690], [1610, 676]], 900, [[0, '#BFEA84'], [0.4, '#7DD069'], [1, '#3FA65F']], { color: '#F2FFC2', width: 11 }, () => {
    glow(a, 460, 758, 640, 80, '#FCFFD2', 0.75);
    glow(a, 1120, 800, 360, 50, '#EFFFB8', 0.4);
  });
  for (const [x, y, s] of [[1420, 716, 1.05], [1560, 742, 1.4]] as const) fir(a, x, y, s, pines, RAMPS.bark);
  fir(a, 56, 762, 1.36, pines, RAMPS.bark);
  windSock(a, 222, 786, 412);

  // Wild flowers
  const roll = dice(5);
  /** Tiny flowers all over the meadow, but not on the trunk or the pole. The golden ratio keeps them evenly apart. */
  const scatter = (count: number, start: number) =>
    Array.from({ length: count }, (_, i): Point => [round(20 + ((i * 0.618 + start) % 1) * 1560), roll(748, 852)]).filter(([x, y]) => (x > 90 && Math.abs(x - 222) > 14) || y > 790);
  tufts(a, [[330, 852, 1.1], [520, 884, 1.3], [90, 838, 1.2], [1130, 870, 1.2], [1480, 846, 1.2], [900, 892, 1.2], [440, 768, 0.6], [1010, 756, 0.6], [1186, 762, 0.7]], '#2E9E5B', 0.75);
  const poppy: Bloom = { petal: '#FF9F5A', shade: '#E0552B', heart: '#6B2F3A', stem: '#23845A' };
  const daisy: Bloom = { petal: '#FFFFFF', shade: '#B9DCE8', heart: '#FBBF24', stem: '#23845A' };
  const bell: Bloom = { petal: '#7FB4FF', shade: '#3B6FE0', heart: '#FFE08A', stem: '#23845A' };
  specks(a, scatter(24, 0.02), 6, '#FFFFFF', 0.85);
  specks(a, scatter(21, 0.05), 6, '#FFD24A', 0.9);
  glow(a, 1384, 890, 90, 12, '#0F6A4E', 0.5);
  magnifier(a, 1288, 786, 40, () => {
    a.line('M4 60C0 40 6 24 2 8', '#2E9E5B', 7);
    a.flat('M4 40C14 20 30 22 38 26C32 42 18 48 4 40Z', '#5CC45A');
    const petals = [0, 1, 2, 3, 4].map((i): Point => [round(2 + Math.sin(i * 1.2566) * 15), round(4 - Math.cos(i * 1.2566) * 15)]);
    specks(a, petals.map(([x, y]): Point => [x + 2, y + 2]), 23, '#E45C99');
    specks(a, petals, 22, '#FFC9DF');
    a.dot(2, 4, 9, 9, '#FBBF24');
  });
  tufts(a, [[1366, 898, 1], [1396, 904, 1.2]], '#2E9E5B');
  flowers(a, [[38, 890, 60], [118, 900, 84], [250, 896, 50], [1436, 902, 58], [1496, 902, 84], [1576, 888, 66], [622, 906, 36]], 1, poppy);
  flowers(a, [[76, 902, 44], [176, 904, 58], [302, 904, 40], [1466, 906, 38], [1540, 904, 50], [676, 908, 28], [980, 906, 34]], 0.9, daisy);
  flowers(a, [[20, 906, 34], [146, 906, 34], [214, 908, 74], [1518, 908, 34], [1558, 908, 30], [1594, 906, 46], [1150, 906, 30], [932, 908, 24]], 0.8, bell);
});

export default [beach, kingdom, forest, lab, space, valley];
