/**
 * Science: instruments of the laboratory, the earth and what lies in space and in the ground.
 */
import { object } from '../define.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { dusk, facet, mass, puffs } from './nature.ts';
import { blob, ellipse, mix, RAMPS, roundRect, type Ramp } from '../../../art/src/kit.ts';
import { smoothLine } from '../../../art/src/scenery.ts';

const GLASS: Ramp = { light: '#EDF6FF', base: '#CDE3F9', deep: '#94BDE9', shade: '#7BA9D9' };
const NIGHT: Ramp = { light: '#7483C9', base: '#3A4890', deep: '#27326E', shade: '#171F48' };
const STEEL: Ramp = { light: '#FFFFFF', base: '#D5DEF5', deep: '#9CABDA', shade: '#56639A' };

/** An ellipse that is turned by `turn` degrees. `way` -1 runs backwards, which cuts a hole into the shape before it. */
function oval(cx: number, cy: number, rx: number, ry: number, turn = 0, way = 1): string {
  const [kx, ky] = [rx * 0.5523, ry * 0.5523 * way];
  const y = ry * way;
  return put(`M${-rx} 0C${-rx} ${round(-ky)} ${round(-kx)} ${-y} 0 ${-y}C${round(kx)} ${-y} ${rx} ${round(-ky)} ${rx} 0C${rx} ${round(ky)} ${round(kx)} ${y} 0 ${y}C${round(-kx)} ${y} ${-rx} ${round(ky)} ${-rx} 0Z`, cx, cy, turn);
}

/** Part of a tube that lies along an axis: from `x0` to `x1` with the half widths `h0` and `h1`. */
const barrel = (x0: number, x1: number, h0: number, h1 = h0, cut = 8) => facet([[x0, -h0, cut], [x1, -h1, cut], [x1, h1, cut], [x0, h0, cut]]);

/* ---------- the earth ---------- */

type Place = [longitude: number, latitude: number];

/** Coastlines in degrees, simplified as if they were cut out of vinyl. */
const LANDS: Place[][] = [
  // Africa
  [[-6, 35.8], [3, 37], [10.5, 37.2], [11, 33.6], [19, 30.4], [22, 32.8], [31, 31.3], [32.6, 29.8], [35.4, 24], [37.4, 20], [39.6, 15.4], [43.2, 11.6], [51.2, 11.8], [48, 4.6], [41.8, -1.8], [39, -6.4], [40.6, -14.6], [35, -20], [35.4, -24.4], [32.4, -28.4], [27, -33.8], [18.6, -34.4], [15.2, -27], [11.8, -17.6], [13.4, -10], [9, -1], [9.4, 3.6], [4.4, 6.2], [-4, 5], [-7.8, 4.4], [-13.2, 9], [-17.2, 14.6], [-16.6, 21], [-13, 27.8], [-9.8, 31]],
  // Madagascar
  [[49.4, -12], [50.2, -16], [47.2, -25], [44, -24.6], [44.2, -17]],
  // Arabia and Asia
  [[32.6, 29.8], [34.4, 27.8], [35, 29.4], [39, 21.4], [43.2, 12.8], [52, 15.8], [59.8, 22.4], [56.4, 25.6], [51.4, 24.6], [48.4, 29.8], [56.6, 27], [66.6, 25.2], [72.8, 20], [77.4, 8.2], [80.2, 14.6], [88, 21.8], [94.4, 16.4], [98.4, 9], [103.4, 1.6], [101, 12.6], [108.8, 12], [106.6, 19.4], [118, 24.6], [121.6, 31], [140, 45], [160, 62], [140, 73], [105, 77.4], [80, 73.4], [68, 69], [44, 67.6], [30, 60], [30, 46], [37, 46.6], [41.6, 41.6], [30, 41.2], [26.6, 38.6], [30.4, 36.6], [36, 36.4], [34.4, 31.4]],
  // Europe
  [[-5.6, 36.2], [-9.2, 38.6], [-8.8, 43.2], [-1.6, 43.6], [-4.4, 48.4], [1.8, 50.8], [8.4, 54], [8.4, 57.2], [11, 54.6], [19, 54.6], [23.6, 59], [30, 60], [22.4, 60.4], [24.6, 65.6], [18, 62], [16.4, 57], [12.4, 56.4], [10.6, 59], [5.6, 59.4], [12.4, 66], [22, 70.6], [32, 69.6], [44, 67.6], [50, 56], [40, 46], [30, 46.4], [28.2, 42], [23.4, 40.2], [23.2, 36.6], [19.4, 41], [13.4, 45.4], [18, 40.2], [15.8, 38], [10.2, 43.8], [3.2, 42.8], [-0.4, 38.6]],
  // Great Britain, Ireland, Iceland
  [[-5, 50.2], [1.2, 51.6], [-1.8, 55.4], [-3, 58.6], [-5.6, 57], [-3.4, 53.6]],
  [[-10.4, 51.6], [-6, 52.2], [-5.6, 54.6], [-8, 55.4], [-10, 54]],
  [[-23, 64.6], [-14.4, 65], [-17, 66.6], [-22, 66.2]],
  // South America
  [[-50, 1], [-44, -2.4], [-35.2, -5.6], [-35.4, -9.6], [-39, -14], [-40.4, -21.6], [-48.4, -26], [-53.6, -34], [-58, -38], [-65, -42], [-69, -52], [-74, -48], [-71, -28], [-70, -18], [-81, -5], [-77, 8], [-62, 10.4]],
];
const CASPIAN: Place[] = [[47.4, 45.4], [51.6, 47], [53.2, 45], [50.4, 44.2], [52.6, 41.6], [54, 37], [49.6, 37.2], [49.4, 40.4], [47.6, 42.8]];
const GREENLAND: Place[] = [[-44, 60], [-32, 68], [-20, 71], [-18, 77], [-28, 83], [-58, 82], [-70, 77], [-54, 70], [-52, 64]];
const DESERT: Place[] = [[-19, 27], [-4, 31], [16, 29], [33, 32], [44, 31], [54, 24], [56, 18], [46, 17], [38, 18], [22, 16], [4, 16], [-18, 17]];
const VIEW: Place = [21, 13];
const GLOBE = 218;

/** Where a place lies in the picture. What is on the far side is moved to the rim. */
function seen([longitude, latitude]: Place): Point {
  const [l, p, tilt] = [rad(longitude - VIEW[0]), rad(latitude), rad(VIEW[1])];
  const x = Math.cos(p) * Math.sin(l);
  const y = Math.cos(tilt) * Math.sin(p) - Math.sin(tilt) * Math.cos(p) * Math.cos(l);
  const front = Math.sin(tilt) * Math.sin(p) + Math.cos(tilt) * Math.cos(p) * Math.cos(l) > 0;
  const reach = GLOBE * (front ? 1 : 1.04 / Math.hypot(x, y));
  return [round(256 + x * reach), round(256 - y * reach)];
}

/* ---------- the ammonite ---------- */

const GROWTH = 1.92;

/** A point on the shell. `turns` counts back from the opening (0), `share` runs from the inner edge of the coil (0) to the outer (1). */
function shell(turns: number, share: number, size: number, cx: number, cy: number): Point {
  const outer = size * GROWTH ** turns;
  const r = outer * (1 / GROWTH + (1 - 1 / GROWTH) * share);
  const angle = rad(118 + turns * 360);
  return [round(cx + r * Math.cos(angle)), round(cy + r * Math.sin(angle))];
}

export default [
  object('microscope', (a) => {
    const { blue, yellow, sky, coral } = RAMPS;
    // Tube and eyepiece lean towards the one who looks. Their lower end goes into the head.
    const tube = (d: string) => put(d, 262, 172, -122);
    mass(a, tube(barrel(100, 152, 30, 28)), NIGHT, 7);
    mass(a, tube(barrel(144, 166, 37, 37, 9)), NIGHT, 6);
    mass(a, tube(barrel(20, 104, 40)), STEEL, 9);
    mass(a, tube(barrel(90, 113, 46, 46, 9)), yellow, 6);
    // The second lens on the turret points away.
    const spare = (d: string) => put(d, 250, 226, 48);
    mass(a, spare(barrel(0, 78, 20, 17)), STEEL, 5);
    mass(a, spare(barrel(70, 90, 13, 12, 5)), NIGHT, 3);
    mass(a, 'M190 426L200 396C202 388 208 384 216 384L264 384C272 384 278 388 280 396L290 426Z', STEEL, 6);
    a.dot(240, 386, 28, 8, yellow.light);
    // One bow carries everything: from the foot around the back to the head.
    mass(a, 'M312 436C366 396 390 336 380 286C370 238 336 210 292 208L214 208C188 208 172 192 172 164C172 134 190 116 220 116L300 116C368 118 420 150 446 198C486 270 472 376 412 436Z', blue, 13);
    a.shine(208, 140, 19, 8, -18, 0.65);
    mass(a, 'M76 456C76 430 96 420 126 420L396 420C428 420 446 434 446 454C446 474 432 486 408 486L114 486C90 486 76 478 76 456Z', NIGHT, 11);
    a.shine(136, 436, 26, 5, 0, 0.35);
    // Stage with a glass slide and a clip, and the condenser below it.
    mass(a, facet([[212, 344, 4], [268, 344, 4], [260, 368, 6], [220, 368, 6]]), STEEL, 4);
    mass(a, roundRect(112, 320, 290, 28, 14), NIGHT, 7);
    mass(a, roundRect(158, 308, 156, 14, 5), { ...sky, light: '#FFFFFF' }, 3);
    a.dot(240, 311, 17, 4.5, coral.base);
    a.tube('M140 322L140 304L170 304', 8, 'metal', { gloss: false });
    // Turret and the lens above the slide.
    mass(a, facet([[218, 232, 4], [262, 232, 4], [262, 280, 5], [253, 298, 5], [227, 298, 5], [218, 280, 5]]), STEEL, 6, () => {
      a.flat('M210 258L270 258L270 270L210 270Z', yellow.base);
      a.flat('M254 258L270 258L270 270L254 270Z', yellow.deep);
    });
    mass(a, 'M188 206L306 206C306 234 286 250 247 250C208 250 188 234 188 206Z', NIGHT, 9);
    // Focus wheel.
    a.ball(424, 362, 41, 41, yellow, { shade: 0.1, gloss: false });
    a.ball(424, 362, 21, 21, { light: '#FFE9A8', base: '#FFD257', deep: yellow.deep, shade: yellow.shade }, { shade: 0.14, gloss: false });
    a.shine(404, 338, 10, 5, -36, 0.8);
  }),

  object('flask', (a) => {
    const { purple } = RAMPS;
    const body = 'M202 70L310 70L310 176C310 196 314 210 324 226L446 406C470 446 450 484 404 484L108 484C62 484 42 446 66 406L188 226C198 210 202 196 202 176Z';
    mass(a, body, GLASS, 12, () => a.flat('M202 60L310 60L310 104L202 104Z', a.linear([[0, GLASS.shade, 0.6], [1, GLASS.shade, 0]])));
    const bubble = (x: number, y: number, r: number, color: string, opacity: number) => {
      a.dot(x, y, r, r, color, opacity);
      a.dot(x + r * 0.1, y + r * 0.14, r * 0.78, r * 0.76, mix(purple.base, purple.light, 0.35), 0.5);
      a.shine(x - r * 0.34, y - r * 0.38, r * 0.3, r * 0.2, -34, 0.95);
    };
    mass(a, 'M146 320L366 320L428 412C444 442 430 466 400 466L112 466C82 466 68 442 84 412Z', purple, 15, () => {
      a.dot(256, 326, 130, 34, glow(a, purple.shade, 0.7));
      for (const [x, y, r] of [[182, 414, 17], [242, 384, 11], [300, 424, 21], [330, 372, 11], [220, 446, 9], [262, 438, 7], [352, 442, 9], [136, 440, 9]] as const) bubble(x, y, r, purple.light, 0.7);
      // Marks to read how much is in it.
      a.line('M358 364L380 364M362 394L400 394M392 424L418 424', '#FFFFFF', 7, 0.85);
    });
    mass(a, ellipse(256, 320, 112, 19), { light: '#E6DAFF', base: '#B79BFA', deep: purple.base, shade: purple.deep }, 3);
    for (const [x, y, r] of [[236, 262, 13], [274, 226, 9], [246, 186, 7], [268, 152, 5]] as const) bubble(x, y, r, purple.base, 0.55);
    // Light on the glass, then the rim.
    a.line('M218 112L218 176C218 204 212 218 202 234L176 272', '#FFFFFF', 9, 0.9);
    a.line('M158 299L146 317', '#FFFFFF', 9, 0.9);
    mass(a, roundRect(180, 34, 152, 42, 21), GLASS, 8);
    a.line('M202 49L252 49', '#FFFFFF', 7, 0.95);
  }),

  object('magnifier', (a) => {
    const { yellow, bark, sky } = RAMPS;
    const at = (d: string) => put(d, 210, 210, 45);
    mass(a, at(barrel(160, 214, 22, 22, 6)), yellow, 7);
    mass(a, at(facet([[204, -34, 14], [372, -40, 34], [372, 40, 34], [204, 34, 14]])), bark, 11, () => {
      a.line(at('M232 -8L334 -10M232 14L320 16'), bark.deep, 5, 0.45);
    });
    a.line(at('M226 -19L300 -22'), '#FFFFFF', 7, 0.45);
    mass(a, at(barrel(196, 222, 40, 40, 10)), yellow, 7);
    // The glass: shade under the rim, a bright far edge and two reflections.
    const lens = ellipse(210, 210, 146, 146);
    a.clip(lens, () => {
      a.flat(lens, a.linear([[0, '#EAF7FF'], [0.5, '#C9E9FF'], [1, '#8ECBFA']], 55));
      a.raw(`<path fill="${sky.shade}" fill-rule="evenodd" opacity=".3" transform="translate(11 13)" d="M-99 -99H700V700H-99Z${lens}"/>`);
      a.raw(`<path fill="#FFFFFF" fill-rule="evenodd" opacity=".6" transform="translate(-9 -10)" d="M-99 -99H700V700H-99Z${ellipse(210, 210, 141, 141)}"/>`);
      a.flat('M112 268L262 98L306 124L148 310Z', '#FFFFFF', 0.5);
      a.flat('M172 328L324 148L338 166L190 340Z', '#FFFFFF', 0.4);
    });
    mass(a, oval(210, 210, 176, 176) + oval(210, 210, 137, 137, 0, -1), yellow, 11);
    a.line('M66 176C76 122 114 80 162 66', '#FFFFFF', 11, 0.75);
    a.line('M60 214L60 206', '#FFFFFF', 10, 0.6);
  }),

  object('telescope', (a) => {
    const { turquoise, yellow, bark, sky } = RAMPS;
    const at = (d: string) => put(d, 246, 206, -32);
    // Tripod: the far leg first.
    const leg = (x0: number, x1: number, y1: number, paint: Ramp) => {
      mass(a, facet([[x0 - 14, 278, 4], [x0 + 14, 278, 4], [x1 + 11, y1, 6], [x1 - 11, y1, 6]]), paint, 6);
      mass(a, roundRect(x1 - 17, y1 - 14, 34, 24, 11), NIGHT, 5);
    };
    leg(256, 262, 452, { light: bark.base, base: '#8F5637', deep: '#6E3F2D', shade: bark.shade });
    leg(238, 134, 468, bark);
    leg(274, 388, 468, bark);
    mass(a, 'M214 262C214 246 298 246 298 262L292 304C290 316 222 316 220 304Z', NIGHT, 8);
    mass(a, facet([[232, 226, 6], [280, 214, 6], [280, 262, 6], [232, 262, 6]]), yellow, 6);
    // From the eyepiece to the big lens every tube slides into the next.
    mass(a, at(barrel(-238, -212, 40, 40, 11)), NIGHT, 7);
    mass(a, at(barrel(-218, -110, 31)), STEEL, 8);
    mass(a, at(barrel(-128, -104, 48, 48, 9)), yellow, 7);
    mass(a, at(barrel(-108, 52, 45)), turquoise, 10);
    a.line(at('M-88 -24L18 -24'), '#FFFFFF', 9, 0.5);
    mass(a, at(barrel(34, 62, 63, 63, 10)), yellow, 9);
    mass(a, at(barrel(58, 206, 58, 62, 6)), turquoise, 12);
    a.line(at('M80 -33L156 -35'), '#FFFFFF', 11, 0.5);
    // The small finder on top.
    mass(a, at(barrel(74, 92, 74, 74, 5)), NIGHT, 5);
    mass(a, at('M40 -96L142 -96L142 -72L40 -72Z'), NIGHT, 5);
    mass(a, at('M134 -102C148 -102 148 -66 134 -66Z'), yellow, 3);
    // The rim with the glass, turned a little towards us.
    mass(a, at('M196 -74C188 -74 184 -68 184 -60L184 60C184 68 188 74 196 74L216 74L216 -74Z'), yellow, 10);
    mass(a, at(oval(216, 0, 26, 74)), yellow, 5);
    const glass = at(oval(218, 0, 19, 60));
    mass(a, glass, { ...sky, light: '#FFFFFF' }, 5);
    a.shine(422, 66, 5, 20, -32, 0.95);
  }),

  object('thermometer', (a) => {
    const { red } = RAMPS;
    const body = 'M190 98C190 6 322 6 322 98L322 262C322 282 330 294 340 306C358 326 370 350 370 378C370 440 319 490 256 490C193 490 142 440 142 378C142 350 154 326 172 306C182 294 190 282 190 262Z';
    mass(a, body, GLASS, 13);
    // The hollow for the liquid.
    const hollow = 'M224 104C224 62 288 62 288 104L288 280C288 298 298 306 310 316C330 332 342 352 342 378C342 426 303 463 256 463C209 463 170 426 170 378C170 352 182 332 202 316C214 306 224 298 224 280Z';
    a.flat(hollow, '#FFFFFF', 0.95);
    a.clip(hollow, () => {
      a.flat('M172 60L340 60L340 470L172 470Z', a.linear([[0, '#FFFFFF', 0], [0.7, GLASS.base, 0], [1, GLASS.base, 0.8]], 20));
    });
    mass(a, 'M238 190C238 166 274 166 274 190L274 292C274 308 284 314 296 322C314 334 326 354 326 378C326 418 295 447 256 447C217 447 186 418 186 378C186 354 198 334 216 322C228 314 238 308 238 292Z', red, 11);
    a.shine(222, 364, 11, 22, 26, 0.8);
    a.line('M249 192L249 290', '#FFFFFF', 6, 0.5);
    // Degrees.
    for (let i = 0; i < 7; i++) a.line(`M${i % 2 ? 300 : 294} ${112 + i * 27}L312 ${112 + i * 27}`, NIGHT.base, 6, 0.9);
    a.line('M206 100C206 76 212 60 224 48', '#FFFFFF', 9, 0.95);
    a.line('M206 126L206 134', '#FFFFFF', 9, 0.95);
  }),

  object('earth', (a) => {
    const ocean: Ramp = { light: '#8FD0FF', base: '#2F86EE', deep: '#1C52C4', shade: '#1E2F86' };
    const { leaf, snow } = RAMPS;
    const globe = ellipse(256, 256, GLOBE, GLOBE);
    // All coasts run the same way round: where two of them overlap they add up to one land. A lake runs the other way and is cut out.
    const shape = (coast: Place[], lake = false) => {
      const points = coast.map(seen);
      const area = points.reduce((sum, [x, y], i) => sum + x * points[(i + 1) % points.length][1] - y * points[(i + 1) % points.length][0], 0);
      return put(blob(area > 0 === lake ? points.reverse() : points, 0.75), 0, 0);
    };
    const land = LANDS.map((coast) => shape(coast)).join('') + shape(CASPIAN, true);
    const ice = shape(GREENLAND);
    mass(a, globe, ocean, 20, () => {
      a.flat(put(land + ice, 4, 6), ocean.shade, 0.35);
      a.clip(land, () => {
        // Land takes the light of the whole globe. The Sahara and Arabia are sand.
        mass(a, globe, leaf, 20);
        const sand = shape(DESERT);
        a.flat(sand, a.linear([[0, '#FFEBB0'], [1, '#F5C978']], 40));
        a.line(sand, '#D9DC7A', 7, 0.55);
      });
      a.clip(ice, () => mass(a, globe, { ...snow, deep: '#C2D6F5' }, 20));
      // Weather.
      for (const [x, y, s] of [[108, 338, 1.05], [410, 338, 0.95], [206, 440, 0.8]] as const) {
        const cloud = puffs([[x - 26 * s, y, 11 * s], [x - 6 * s, y - 7 * s, 18 * s], [x + 18 * s, y - 2 * s, 13 * s], [x + 34 * s, y + 2 * s, 9 * s]]);
        a.group('translate(3 5)', () => a.flat(cloud, ocean.shade, 0.3));
        mass(a, cloud, snow, 4);
      }
    });
    a.shine(146, 128, 34, 17, -40, 0.75);
    a.shine(108, 176, 8, 14, 26, 0.55);
  }),

  object('planet', (a) => {
    const { purple, yellow, pink } = RAMPS;
    const turn = -20;
    const [cx, cy, r] = [256, 256, 160];
    const [wide, high, hole] = [242, 84, 0.72];
    const at = (d: string) => put(d, cx, cy, turn);
    const ring = (outer: number, inner: number) => oval(cx, cy, wide * outer, high * outer, turn) + oval(cx, cy, wide * inner, high * inner, turn, -1);
    const gold: Ramp = { light: '#FFF0B8', base: '#FFD057', deep: '#F0962B', shade: yellow.shade };
    // The whole ring first. Its near half stays free when the ball is drawn. The flat disc keeps the seam closed.
    a.dot(cx, cy, r - 1, r - 1, purple.deep);
    mass(a, ring(1, hole), gold, 8, () => {
      a.flat(ring(0.84, 0.8), gold.deep, 0.75);
      a.flat(ring(0.97, 0.93), '#FFFFFF', 0.4);
      a.dot(318, 204, 160, 70, glow(a, purple.shade, 0.65), 1, turn);
    });
    const half = (size: number, way: number) => {
      const [x, y] = [round(wide * size * way), round(high * size)];
      return `${x} 0C${x} ${round(y * 0.5523)} ${round(x * 0.5523)} ${y} 0 ${y}C${round(-x * 0.5523)} ${y} ${-x} ${round(y * 0.5523)} ${-x} 0`;
    };
    a.clip(`M-99 -99V700H700V-99Z${at(`M${half(1, 1)}L${half(hole, -1)}Z`)}`, () => {
      const ball = ellipse(cx, cy, r, r);
      mass(a, ball, purple, 18, () => {
        // Bands bend around the ball.
        const band = (y: number, h: number, color: string, opacity: number) =>
          a.flat(at(`M-180 ${y}C-96 ${y + 38} 96 ${y + 38} 180 ${y}L180 ${y + h}C96 ${y + h + 38} -96 ${y + h + 38} -180 ${y + h}Z`), color, opacity);
        band(-134, 22, purple.light, 0.35);
        band(-94, 38, pink.base, 0.6);
        band(-36, 15, purple.light, 0.4);
        band(64, 28, pink.base, 0.55);
        band(112, 16, purple.light, 0.35);
        band(38, 26, purple.shade, 0.4);
        dusk(a, ball, 18, purple.shade, 0.26);
      });
    });
    a.shine(184, 162, 35, 18, -38, 0.75);
    a.shine(144, 212, 8, 14, 20, 0.5);
  }),

  object('fossil', (a) => {
    const stone: Ramp = { light: '#F5EBDA', base: '#D8C5A8', deep: '#AE9374', shade: '#7F6750' };
    const horn: Ramp = { light: '#E8BC8E', base: '#B9814F', deep: '#865537', shade: '#5B382A' };
    const [cx, cy, size] = [246, 240, 212];
    const at = (turns: number, share: number) => shell(turns, share, size, cx, cy);
    const along = (from: number, to: number, share: number) => {
      const steps = Math.ceil(Math.abs(to - from) * 18);
      return Array.from({ length: steps + 1 }, (_, i) => at(from + ((to - from) * i) / steps, share));
    };
    mass(a, facet([[62, 118, 44], [206, 34, 60], [392, 52, 56], [484, 188, 60], [462, 376, 54], [336, 478, 60], [146, 470, 54], [30, 332, 64]]), stone, 22, () => {
      for (const [x, y, r] of [[72, 330, 6], [444, 330, 7], [430, 128, 5], [316, 454, 5], [96, 380, 8], [456, 236, 5], [376, 84, 5], [404, 420, 6]] as const) a.dot(x, y, r, r * 0.75, stone.deep, 0.7);
      a.line('M422 96L404 118L410 142M62 214L82 232L76 258', stone.deep, 6, 0.7);
      a.line('M424 99L407 119L413 141M65 216L86 232L80 256', '#FFFFFF', 3, 0.5);
    });
    const [mouth, lip] = [at(0, 0), at(0.02, 0.5)];
    const outline = `${smoothLine(along(-1, 0, 1))}Q${lip.join(' ')} ${mouth.join(' ')}Z`;
    a.flat(put(outline, 10, 13), stone.shade, 0.55);
    mass(a, outline, horn, 15, () => {
      const band = (from: number, to: number) => `${smoothLine(along(0.03, -3.4, from))}${smoothLine(along(-3.4, 0.03, to)).replace('M', 'L')}Z`;
      a.flat(band(0.42, 0.72), horn.light, 0.35);
      for (const [start, end, width] of [[0, -1, 8], [-1, -2, 4.4], [-2, -3.2, 2.4]] as const) {
        const ribs: string[] = [];
        for (let turns = start; turns > end + 0.001; turns -= 1 / 24) ribs.push(`M${at(turns, 0.08).join(' ')}Q${at(turns + 0.012, 0.55).join(' ')} ${at(turns + 0.038, 0.98).join(' ')}`);
        a.line(ribs.join(''), horn.shade, width, 0.55);
        a.line(put(ribs.join(''), -width * 0.7, -width * 0.8), horn.light, width * 0.7, 0.6);
      }
      a.flat(band(-0.05, 0.1), horn.shade, 0.9);
    });
  }),
];
