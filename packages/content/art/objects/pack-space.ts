/**
 * The space pack: who and what flies up there.
 * The astronaut and the alien have the family face, everything else is a thing.
 */
import { object } from '../define.ts';
import { blush, cast, flip, follow, form, limb, move, outline, oval, twin, type Joint } from './animals-wild.ts';
import { glow, put, rad, round } from './fruits.ts';
import { facet, mass } from './nature.ts';
import { GOLD, NIGHT, plate, STEEL } from './places.ts';
import { Art, blob, ellipse, mix, RAMPS, type Ramp } from '../../../art/src/kit.ts';

/* ---------- materials ---------- */

const SUIT: Ramp = { light: '#FFFFFF', base: '#F0F4FF', deep: '#BCCAF0', shade: '#8FA1D6' };
const GEAR: Ramp = { light: '#D5DEF7', base: '#A5B4DF', deep: '#7888C2', shade: '#56639A' };

/** An ellipse that runs backwards. After another shape it cuts a hole into it. */
function gap(cx: number, cy: number, rx: number, ry: number, turn = 0): string {
  const [kx, ky] = [rx * 0.5523, ry * 0.5523];
  return put(`M${-rx} 0C${-rx} ${ky} ${-kx} ${ry} 0 ${ry}C${kx} ${ry} ${rx} ${ky} ${rx} 0C${rx} ${-ky} ${kx} ${-ry} 0 ${-ry}C${-kx} ${-ry} ${-rx} ${-ky} ${-rx} 0Z`, cx, cy, turn);
}

/** An open hand with three fingers and a thumb, as one outline. It grows from the wrist at (x, y) and leans by `turn` degrees. */
const HAND = outline([[-21, 8, 0.4], [-26, -6], [-44, -17], [-50, -33], [-34, -39], [-26, -43, 0.3], [-36, -70], [-28, -86], [-12, -78], [-8, -57, 0.3], [-8, -84], [5, -96], [17, -83], [16, -56, 0.3], [20, -72], [36, -79], [43, -63], [31, -28], [22, 8, 0.4]]);
const hand = (x: number, y: number, turn: number, size = 1) => put(HAND, x, y, turn, size);

/** A sturdy ring that closes the round end of a sleeve. */
function cuff(a: Art, spine: Joint[], paint: Ramp) {
  const { x, y, dx, dy, half } = follow(spine, spine.length - 1);
  const h = half + 3;
  form(a, put(facet([[-3, -h, 10], [half - 1, -h, 10], [half - 1, h, 10], [-3, h, 10]]), x, y, (Math.atan2(dy, dx) * 180) / Math.PI), paint, 6);
}

/** Where a local place ends up in the picture. */
function spot(at: (d: string) => string, x: number, y: number): [number, number] {
  const [px, py] = at(`M${round(x)} ${round(y)}`).slice(1).split(' ').map(Number);
  return [px, py];
}

/** Draws a part once and shows it twice, the second time `dx` further right. The light is right on both, because nothing is turned. */
function twice(a: Art, name: string, dx: number, content: (part: Art) => void) {
  const part = new Art(`${a.name}-${name}`);
  content(part);
  const id = a.def((key) => `<g id="${key}">${part.inner()}</g>`);
  a.raw(`<use href="#${id}"/><use href="#${id}" x="${dx}"/>`);
}

export default [
  object('astronaut', (a) => {
    const { orange, blue } = RAMPS;
    const skin = RAMPS.skinTan;
    const hair: Ramp = { light: '#9A6549', base: '#5E3A2E', deep: '#432724', shade: '#2E1A1C' };
    // Life support on the back.
    form(a, plate(136, 266, 240, 148, 40), GEAR, 11);
    // Legs and boots.
    twice(a, 'leg', 88, (leg) => {
      form(leg, facet([[174, 376, 4], [250, 376, 4], [247, 462, 4], [177, 462, 4]]), SUIT, 9, () => {
        leg.flat('M162 370L262 370L262 428L162 428Z', leg.linear([[0, SUIT.shade, 0.9], [1, SUIT.shade, 0]]));
      });
      form(leg, 'M173 458C171 444 178 440 188 440L236 440C246 440 253 444 251 458L256 474C257 484 252 489 242 489L182 489C172 489 167 484 168 474Z', orange, 8, () => leg.flat('M152 479L272 479L272 500L152 500Z', orange.shade));
      leg.shine(192, 454, 9, 4, -12, 0.6);
    });
    // Arms: one waves, the other hangs down.
    const wave: Joint[] = [[196, 330, 35], [126, 348, 33], [84, 300, 27]];
    form(a, limb(wave), SUIT, 10, () => a.line('M114 346L122 322M126 352L140 332', SUIT.shade, 5, 0.6));
    form(a, flip(hand(442, 270, 18, 0.95), 256), orange, 6);
    cuff(a, wave, blue);
    const rest: Joint[] = [[318, 332, 35], [384, 362, 33], [414, 406, 27]];
    form(a, limb(rest), SUIT, 10, () => a.line('M386 388L402 366', SUIT.shade, 5, 0.6));
    form(a, limb([[412, 430, 14], [394, 456, 12]]), orange, 4);
    form(a, oval(429, 446, 31, 33), orange, 7, () => a.line('M424 462C430 466 438 466 444 462', orange.deep, 5, 0.7));
    cuff(a, rest, blue);
    // Body, with hoses that run around it to the back.
    const body = twin(256, [[256, 280], [314, 288], [348, 328], [352, 376], [330, 408], [256, 418]]);
    const helmet = oval(256, 166, 145, 140);
    form(a, body, SUIT, 13, () => {
      cast(a, helmet, SUIT.shade, { opacity: 0.6, dx: 4, dy: 18 });
      a.line('M150 384C190 398 322 398 362 384', GEAR.base, 11);
      a.tube('M210 364C186 368 164 356 146 330', 13, orange);
      a.tube('M302 364C326 368 348 356 366 330', 13, orange);
    });
    form(a, plate(204, 330, 104, 56, 16), NIGHT, 6);
    a.ball(232, 358, 12, 12, 'coral', { shade: 0.12, gloss: false });
    a.ball(262, 358, 12, 12, 'yellow', { shade: 0.12, gloss: false });
    a.line('M288 348L288 369', RAMPS.turquoise.light, 9);
    // The helmet stands in its collar.
    form(a, oval(256, 290, 100, 30), blue, 7);
    twice(a, 'ear', 296, (ear) => form(ear, plate(87, 132, 42, 76, 18), orange, 7));
    form(a, helmet, SUIT, 17);
    // The rim of the window is a hollow, so its shade lies on the side of the light.
    a.flat(twin(256, [[256, 64], [336, 84], [375, 170], [339, 256], [256, 278]]), a.linear([[0, '#94A5DA'], [0.55, '#C3D0F2'], [1, '#FFFFFF']], 52));
    const glass = twin(256, [[256, 76], [328, 94], [362, 172], [330, 246], [256, 266]]);
    a.clip(glass, () => {
      a.flat(glass, NIGHT.shade);
      a.dot(256, 184, 106, 108, hair.deep);
      const locks = outline([[146, 188], [168, 90], [256, 60], [344, 90], [366, 188], [344, 194, 0.3], [332, 154], [290, 146], [240, 124], [198, 148], [172, 194, 0.3]]);
      form(a, twin(256, [[256, 114], [320, 132], [345, 190], [318, 252], [256, 274]]), skin, 10, () => a.flat(move(locks, 2, 11), skin.deep, 0.5));
      form(a, locks, hair, 7);
      a.line('M214 104C240 96 262 104 284 120', hair.light, 6, 0.5);
      a.eyes(256, 200, 92, 17);
      a.dot(256, 217, 5, 3.6, skin.deep, 0.85);
      a.cheeks(256, 229, 138, 18, 0.45);
      a.smile(256, 230, 42, { open: true });
      a.flat(glass, a.linear([[0, '#BFE6FF', 0.42], [0.36, '#BFE6FF', 0.04], [0.75, '#2F7DCB', 0], [1, '#2F7DCB', 0.4]], 50));
    });
    a.line('M168 144C178 116 198 101 224 93', '#FFFFFF', 11, 0.85);
    a.line('M161 174L161 168', '#FFFFFF', 10, 0.65);
    a.line('M339 224C330 238 318 247 304 253', '#FFFFFF', 7, 0.5);
    a.shine(172, 68, 26, 11, -38, 0.95);
  }),

  object('alien', (a) => {
    const lime = RAMPS.lime;
    const { purple, yellow } = RAMPS;
    // It wears a ring like a planet.
    const [cx, cy, turn, wide, high, hole] = [256, 390, -8, 196, 52, 0.74];
    const half = (size: number, way: number) => {
      const [x, y] = [round(wide * size * way), round(high * size * (size < 1 ? 0.84 : 1))];
      return `${x} 0C${x} ${round(y * 0.5523)} ${round(x * 0.5523)} ${y} 0 ${y}C${round(-x * 0.5523)} ${y} ${-x} ${round(y * 0.5523)} ${-x} 0`;
    };
    /** The half of the ring that lies in front of the belly. */
    const near = put(`M${half(1, 1)}L${half(hole, -1)}Z`, cx, cy, turn);
    const inner = high * hole * 0.84;
    const hoop = oval(cx, cy, wide, high, turn) + gap(cx, cy, wide * hole, inner, turn);
    const body = twin(256, [[256, 90], [342, 106], [402, 170], [396, 244], [338, 298], [322, 352], [330, 420], [300, 454], [256, 460]]);
    for (const side of [-1, 1]) {
      const m = (x: number) => 256 + side * x;
      form(a, limb([[m(52), 118, 9], [m(70), 80, 7], [m(92), 60, 7]]), lime, 4);
      a.ring(m(110), 38, 25, 25, 12, yellow);
      form(a, limb([[m(42), 424, 27], [m(44), 460, 24]]), lime, 7);
      form(a, oval(m(50), 470, 37, 19), lime, 6);
    }
    a.flat(body, lime.deep);
    form(a, hoop, purple, 7, () => a.flat(oval(cx, cy, 180, 46, turn) + gap(cx, cy, 171, 42, turn), purple.light, 0.55));
    // Both arms are up in the air, the left one higher.
    const arm = (elbow: [number, number], wrist: [number, number], lean: number) => limb([[318, 320, 24], [...elbow, 21], [...wrist, 18]]) + hand(wrist[0] + 4, wrist[1] - 4, lean, 0.78);
    form(a, flip(arm([392, 326], [434, 264], 22), 256), lime, 7);
    form(a, arm([390, 336], [432, 292], 36), lime, 7);
    // The body leaves out the near half of the ring, so that the ring is drawn once and shows no seam.
    a.clip(`M-99 -99V700H700V-99Z${near}`, () =>
      form(a, body, lime, 15, () => {
        for (const [x, y, rx, ry] of [[222, 122, 21, 14], [266, 110, 12, 8], [296, 132, 16, 11]] as const) a.dot(x, y, rx, ry, lime.deep, 0.6);
        // The chin.
        a.flat('M160 286C204 324 308 324 352 286L352 356L160 356Z', a.linear([[0.3, lime.shade, 0.6], [0.9, lime.shade, 0]]));
        a.dot(248, 392, 50, 54, lime.light, 0.55);
        a.flat(put(near, 4, 16), lime.shade, 0.45);
      }),
    );
    a.shine(168, 140, 30, 13, -38, 0.7);
    a.eyes(256, 206, 152, 27);
    blush(a, 148, 252, 24);
    blush(a, 364, 252, 24);
    a.smile(256, 242, 66, { open: true });
  }),

  object('ufo', (a) => {
    const { purple, sky, yellow, coral, turquoise } = RAMPS;
    const [cx, cy, turn] = [256, 318, -8];
    const at = (d: string) => put(d, cx, cy, turn);
    // Seen from a little above: the bowl with its engine, the rim, the deck with the lamps, the dome.
    mass(a, at('M-80 80C-74 146 74 146 80 80Z'), { ...turquoise, light: '#D6FFF6', base: '#3FD9C5' }, 8);
    mass(a, at('M-126 60C-118 136 118 136 126 60Z'), NIGHT, 9);
    mass(a, at('M-222 6C-214 60 -134 106 0 106C134 106 214 60 222 6Z'), { light: '#8B5CF6', base: '#7142DD', deep: '#4F2AAE', shade: purple.shade }, 13);
    mass(a, at('M-234 -8C-234 -86 234 -86 234 -8L234 10C234 88 -234 88 -234 10Z'), STEEL, 8);
    const deck = at('M-216 -10C-200 -44 -152 -64 -108 -66L108 -66C152 -64 200 -44 216 -10C216 58 -216 58 -216 -10Z');
    mass(a, deck, purple, 11, () => a.dot(...spot(at, 0, -52), 170, 40, glow(a, purple.shade, 0.7), 1, turn));
    for (const u of [-0.92, -0.48, 0, 0.48, 0.92]) {
      const [x, y] = spot(at, u * 176, Math.sqrt(1 - u * u) * 38 - 7);
      a.dot(x + 1, y + 3, 19, 16, purple.shade, 0.7, turn);
      mass(a, oval(x, y, 16.5, 14.5, turn), yellow, 4);
      a.shine(x - 5, y - 5, 5, 3, -30, 0.9);
    }
    // The glass dome on its collar. Nobody is inside.
    mass(a, at('M-122 -66C-122 -112 122 -112 122 -66L122 -56C122 -8 -122 -8 -122 -56Z'), STEEL, 7);
    const dome = at('M-104 -66C-110 -152 -60 -204 0 -204C60 -204 110 -152 104 -66C100 -30 -100 -30 -104 -66Z');
    a.clip(dome, () => {
      a.flat(dome, a.linear([[0, '#DDF3FF'], [0.6, '#A9DBFF'], [1, '#6FB4F2']], 60));
      a.dot(...spot(at, 0, -62), 104, 27, purple.shade, 0.8, turn);
      // The panel at which the pilot stands.
      mass(a, at('M-62 -70C-62 -92 62 -92 62 -70L70 -44C40 -30 -40 -30 -70 -44Z'), NIGHT, 5);
      for (const [x, color] of [[-34, coral.base], [0, yellow.base], [34, turquoise.light]] as const) a.dot(...spot(at, x, -62), 9, 7, color, 1, turn);
      a.flat(dome, a.linear([[0, '#FFFFFF', 0.55], [0.45, '#CDEBFF', 0.28], [1, '#4A9BE8', 0.4]], 50));
      a.raw(`<path fill="${sky.shade}" fill-rule="evenodd" opacity=".35" transform="translate(-9 -7)" d="M-99 -99H700V700H-99Z${dome}"/>`);
    });
    a.line(at('M-84 -92C-84 -134 -66 -164 -36 -180'), '#FFFFFF', 13, 0.85);
    a.line(at('M-83 -66L-83 -64'), '#FFFFFF', 11, 0.7);
    mass(a, at('M-13 -200L13 -200L9 -222L-9 -222Z'), STEEL, 4);
    a.ball(...spot(at, 0, -232), 15, 15, coral, { shade: 0.12 });
    a.line(at('M-190 -24C-176 -38 -160 -46 -142 -51'), '#FFFFFF', 7, 0.45);
  }),

  object('satellite', (a) => {
    const { blue } = RAMPS;
    const turn = -32;
    const at = (d: string) => put(d, 256, 262, turn, 0.92);
    for (const side of [-1, 1]) {
      const sheet = (x0: number, x1: number, y0: number, y1: number, r: number) => at(facet([[side * x0, y0, r], [side * x1, y0, r], [side * x1, y1, r], [side * x0, y1, r]]));
      a.tube(at(`M${side * 40} 6L${side * 92} 6`), 15, STEEL, { gloss: false });
      a.tube(at(`M${side * 72} 6L${side * 98} -34M${side * 72} 6L${side * 98} 46`), 10, STEEL, { gloss: false });
      const panel = sheet(94, 262, -62, 74, 10);
      a.flat(put(panel, 5, 9), STEEL.shade);
      mass(a, panel, STEEL, 5);
      const cells = sheet(104, 252, -52, 64, 4);
      a.clip(cells, () => {
        a.flat(cells, a.linear([[0, '#6FA5FF'], [0.45, blue.base], [1, blue.shade]], 48));
        a.flat(at(`M${side > 0 ? 118 : -230} 80L${side > 0 ? 178 : -170} -70L${side > 0 ? 212 : -136} -70L${side > 0 ? 152 : -196} 80Z`), '#FFFFFF', 0.2);
        a.line(at([141, 178, 215].map((x) => `M${side * x} -60L${side * x} 70`).join('') + `M${side * 98} -13L${side * 260} -13M${side * 98} 25L${side * 260} 25`), '#A9C7FF', 4, 0.9);
      });
    }
    // Engine, body in gold foil, dish.
    mass(a, at('M-18 84L18 84L34 126C22 134 -22 134 -34 126Z'), NIGHT, 6);
    const body = at(facet([[-50, -64, 12], [50, -64, 12], [50, 92, 12], [-50, 92, 12]]));
    mass(a, body, GOLD, 13, () => {
      // Foil is full of small folds.
      a.flat(at('M-60 -20L-22 6L-60 34ZM-8 -34L34 -22L6 10ZM-30 40L10 26L-6 66ZM18 40L60 22L60 58ZM-60 60L-34 52L-44 90Z'), '#FFF1BC', 0.75);
      a.flat(at('M-22 6L-8 -34L6 10ZM6 10L10 26L-30 40ZM34 -22L60 -30L60 22ZM10 26L18 40L-6 66ZM-60 34L-30 40L-34 52L-60 60Z'), GOLD.deep, 0.45);
    });
    mass(a, at(facet([[-56, -70, 8], [56, -70, 8], [56, -48, 8], [-56, -48, 8]])), STEEL, 5);
    mass(a, at(facet([[-56, 78, 8], [56, 78, 8], [56, 98, 8], [-56, 98, 8]])), STEEL, 5);
    mass(a, at('M-14 -92L14 -92L20 -66L-20 -66Z'), NIGHT, 4);
    mass(a, at('M-92 -118C-78 -70 78 -70 92 -118Z'), STEEL, 9);
    const dish = at('M-92 -118C-92 -168 92 -168 92 -118C92 -68 -92 -68 -92 -118Z');
    mass(a, dish, STEEL, 4);
    const bowl = at('M-80 -118C-80 -158 80 -158 80 -118C80 -78 -80 -78 -80 -118Z');
    a.flat(bowl, a.linear([[0, '#7C8CC4'], [0.5, '#B4C2E8'], [1, '#F4F7FF']], 40));
    a.line(at('M-62 -120L0 -196M62 -120L0 -196M0 -92L0 -196'), NIGHT.base, 6);
    a.ball(...spot(at, 0, -198), 15, 15, 'coral', { shade: 0.12 });
  }),

  object('comet', (a) => {
    const { blue, purple } = RAMPS;
    const [cx, cy, turn] = [160, 356, -42];
    const at = (d: string) => put(d, cx, cy, turn);
    const outer = at('M0 118C-66 118 -118 66 -118 0C-118 -66 -66 -118 0 -118C110 -118 250 -96 400 -104C364 -88 334 -74 310 -56C364 -52 414 -38 466 -14C408 -16 360 -8 322 12C354 18 388 32 416 56C370 46 326 48 286 62C306 70 326 84 340 102C230 86 110 118 0 118Z');
    mass(a, outer, { light: '#7CC4FF', base: '#3E8BFA', deep: '#2A55D6', shade: blue.shade }, 11, () => a.flat(outer, a.linear([[0.4, purple.base, 0], [1, purple.base, 0.95]], -42)));
    const middle = at('M0 106C-60 106 -106 60 -106 0C-106 -60 -60 -106 0 -106C90 -102 196 -78 326 -80C292 -64 266 -52 248 -36C300 -32 342 -22 388 -8C340 -8 296 2 262 16C288 22 312 32 334 48C220 48 100 96 0 106Z');
    a.flat(middle, a.linear([[0.2, '#A5E4FF'], [1, '#62A8FF']], -42));
    const inner = at('M0 96C-54 96 -96 54 -96 0C-96 -54 -54 -96 0 -96C70 -88 150 -58 246 -52C216 -40 196 -32 180 -20C220 -18 258 -10 300 0C258 2 220 8 190 18C208 22 226 28 240 38C160 38 70 82 0 96Z');
    a.flat(inner, a.linear([[0.25, '#F2FDFF'], [1, '#B5E9FF']], -42));
    // The core: a dirty snowball.
    const ice: Ramp = { light: '#FFFFFF', base: '#B9D3F5', deep: '#7C9BDB', shade: '#4F68B4' };
    const core = blob([[80, 356], [92, 306], [134, 276], [186, 278], [228, 312], [240, 362], [216, 410], [168, 436], [116, 424], [86, 394]], 0.95);
    mass(a, core, ice, 12, () => {
      for (const [x, y, r] of [[124, 392, 17], [196, 326, 20], [182, 398, 12], [146, 332, 8], [220, 372, 8]] as const) {
        a.dot(x + r * 0.08, y + r * 0.1, r * 1.08, r * 0.96, '#FFFFFF', 0.7);
        a.dot(x, y, r, r * 0.88, ice.deep);
        a.dot(x + r * 0.14, y + r * 0.18, r * 0.84, r * 0.7, mix(ice.base, ice.deep, 0.45));
      }
    });
    a.shine(120, 312, 17, 8, -40, 0.95);
    for (const [x, y, r] of [[330, 288, 10], [388, 226, 8], [298, 84, 9], [364, 336, 6]] as const) a.ball(x, y, r, r, { light: '#E9FAFF', base: '#8FD3FF', deep: '#4D8FF0', shade: blue.deep }, { shade: 0.14, gloss: false });
  }),

  object('moon-rover', (a) => {
    const { orange, sky } = RAMPS;
    const ground = 396;
    // Dish on its mast, tools at the back.
    a.tube('M96 262L84 150', 9, 'wood', { gloss: false });
    mass(a, facet([[66, 104, 10], [104, 98, 10], [106, 140, 14], [92, 154, 8], [78, 156, 8], [64, 144, 14]]), STEEL, 5);
    a.tube('M392 270L392 150', 12, STEEL, { gloss: false });
    const at = (d: string) => put(d, 390, 118, 16);
    mass(a, at('M-86 -4C-66 62 66 62 86 -4Z'), STEEL, 9);
    mass(a, at('M-86 -4C-86 -42 86 -42 86 -4C86 34 -86 34 -86 -4Z'), GOLD, 4);
    const net = at('M-74 -4C-74 -33 74 -33 74 -4C74 25 -74 25 -74 -4Z');
    a.flat(net, a.linear([[0, '#D97D18'], [0.55, '#F7B437'], [1, '#FFE9A6']], 45));
    a.line(at('M-70 -4L70 -4M-46 -23L46 15M46 -23L-46 15'), GOLD.shade, 3.5, 0.45);
    a.line(at('M-52 -6L0 -62M52 -6L0 -62'), NIGHT.base, 5);
    a.ball(...spot(at, 0, -64), 12, 12, orange, { shade: 0.12 });
    // Far seat and near seat, side by side.
    const seat = (dx: number, dy: number, paint: Ramp) => {
      const sit = (d: string) => put(d, dx, dy);
      mass(a, sit(facet([[166, 164, 14], [198, 160, 14], [220, 268, 10], [190, 278, 10]])), paint, 7);
      mass(a, sit(facet([[186, 254, 12], [284, 250, 12], [286, 276, 12], [190, 282, 12]])), paint, 7);
    };
    seat(18, -12, { light: orange.base, base: '#E87A2C', deep: '#C2561E', shade: orange.shade });
    a.tube('M214 280L214 316M268 278L268 316', 10, NIGHT, { gloss: false });
    seat(0, 0, orange);
    a.line('M176 184L200 180M182 212L206 208M188 240L212 236', '#FFFFFF', 5, 0.6);
    // Console with the stick.
    a.tube('M330 316L330 246', 12, STEEL, { gloss: false });
    a.tube('M312 232L304 204', 8, NIGHT, { gloss: false });
    a.ball(303, 200, 11, 11, 'coral', { shade: 0.12 });
    mass(a, facet([[296, 226, 8], [352, 214, 8], [360, 246, 8], [304, 258, 8]]), NIGHT, 5);
    a.flat(facet([[306, 232, 4], [334, 226, 4], [338, 241, 4], [310, 247, 4]]), sky.base);
    a.dot(346, 230, 4.5, 4.5, GOLD.base);
    // Boxes in gold foil and white.
    const foil = facet([[368, 242, 12], [446, 242, 12], [450, 322, 10], [364, 322, 10]]);
    mass(a, foil, GOLD, 9, () => {
      a.flat('M360 262L388 274L360 292ZM394 238L424 256L404 280ZM434 258L460 250L460 290ZM408 292L432 282L426 312Z', '#FFF1BC', 0.75);
      a.flat('M388 274L404 280L394 238ZM424 256L434 258L432 282ZM388 274L408 292L396 314L368 314Z', GOLD.deep, 0.45);
    });
    mass(a, plate(360, 232, 94, 20, 9), SUIT, 5);
    mass(a, plate(62, 262, 104, 60, 14), SUIT, 8);
    mass(a, plate(56, 254, 116, 22, 10), orange, 5);
    // Frame.
    mass(a, plate(50, 312, 412, 38, 17), STEEL, 9);
    for (const x of [234, 257, 280]) a.dot(x, 330, 5, 5, STEEL.shade, 0.7);
    // Headlight.
    mass(a, facet([[440, 292, 10], [470, 286, 12], [474, 330, 12], [440, 324, 10]]), NIGHT, 5);
    mass(a, oval(472, 308, 10, 23, -4), { light: '#FFFFFF', base: '#FFE68A', deep: '#F7B733', shade: '#D9861A' }, 4);
    // Wheels made of wire, under their mudguards.
    twice(a, 'wheel', 258, (w) => {
      const x = 128;
      const reach = (turn: number, r: number) => `${round(x + Math.cos(rad(turn)) * r)} ${round(ground + Math.sin(rad(turn)) * r)}`;
      w.line(`M${x} 334L${x} ${ground}`, NIGHT.deep, 18);
      mass(w, ellipse(x, ground, 74, 74), GEAR, 10, () => {
        const wire = (lean: number) => Array.from({ length: 22 }, (_, i) => `M${reach((i * 360) / 22, 44)}L${reach((i * 360) / 22 + lean, 76)}`).join('');
        w.line(wire(17) + wire(-17), GEAR.shade, 3.5, 0.6);
      });
      w.dot(x, ground, 48, 48, NIGHT.shade);
      mass(w, ellipse(x, ground, 43, 43), STEEL, 6);
      w.dot(x, ground, 31, 31, w.linear([[0, STEEL.deep], [1, '#FFFFFF']], 50));
      mass(w, ellipse(x, ground, 18, 18), orange, 4);
      w.shine(x - 6, ground - 7, 5, 3, -35, 0.85);
      const guard = `M${reach(202, 84)}A84 84 0 0 1 ${reach(338, 84)}L${reach(336, 104)}A104 104 0 0 0 ${reach(204, 104)}Z`;
      w.raw(`<path d="${guard}" fill="${orange.deep}" stroke="${orange.deep}" stroke-width="7" stroke-linejoin="round"/>`);
      w.line(`M${reach(207, 96)}A96 96 0 0 1 ${reach(333, 96)}`, orange.base, 15);
      w.line(`M${reach(213, 100)}A100 100 0 0 1 ${reach(268, 100)}`, orange.light, 5, 0.9);
    });
  }),

  object('space-station', (a) => {
    const { blue, sky, coral } = RAMPS;
    const at = (d: string) => put(d, 254, 262, -12, 0.98);
    const box = (x0: number, y0: number, x1: number, y1: number, r: number) => at(facet([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]]));
    // Eight wings that catch the sun, on one long girder.
    const wings = [-181, -121, 121, 181].flatMap((x) => [[x, -160], [x, 20]]);
    const each = (mark: (x: number, y: number) => string) => at(wings.map(([x, y]) => mark(x, y)).join(''));
    const sheet = (inset: number) => (x: number, y: number) => facet([[x - 27 + inset, y + inset, 5], [x + 27 - inset, y + inset, 5], [x + 27 - inset, y + 140 - inset, 5], [x - 27 + inset, y + 140 - inset, 5]]);
    a.flat(put(each(sheet(0)), 3, 6), STEEL.shade);
    a.flat(each(sheet(0)), '#EDF2FF');
    for (const [x, y] of wings) a.flat(at(sheet(6)(x, y)), a.linear([[0, '#FFDF94'], [0.5, '#FFB53C'], [1, '#EE8A2B']], 60));
    a.flat(each((x, y) => `M${x - 21} ${y + 84}L${x + 21} ${y + 40}L${x + 21} ${y + 62}L${x - 21} ${y + 106}Z`), '#FFFFFF', 0.4);
    a.line(each((x, y) => [28, 49, 70, 91, 112].map((h) => `M${x - 20} ${y + h}L${x + 20} ${y + h}`).join('')), '#B5601C', 2.6, 0.5);
    a.line(each((x, y) => `M${x} ${y + 3}L${x} ${y + 137}`), '#EDF2FF', 5);
    for (const x of [-181, -121, 121, 181]) a.tube(at(`M${x} -26L${x} 26`), 9, GEAR, { gloss: false });
    mass(a, box(-214, -12, 214, 12, 6), GEAR, 6, () => a.line(at(Array.from({ length: 22 }, (_, i) => `M${-212 + i * 20} ${i % 2 ? -10 : 10}L${-192 + i * 20} ${i % 2 ? 10 : -10}`).join('')), GEAR.shade, 4, 0.7));
    // Radiators.
    for (const x of [-68, 68]) mass(a, box(x - 20, -112, x + 20, -14, 5), SUIT, 5, () => a.line(at([0, 1, 2, 3].map((i) => `M${x - 24} ${-92 + i * 20}L${x + 24} ${-92 + i * 20}`).join('')), SUIT.shade, 3.5, 0.7));
    // Rooms: a row from top to bottom, and two to the sides.
    mass(a, box(-104, 54, 104, 106, 20), SUIT, 9, () => a.flat(at('M-84 50L-70 50L-70 110L-84 110ZM70 50L84 50L84 110L70 110Z'), blue.base));
    mass(a, box(-17, -150, 17, -128, 5), NIGHT, 4);
    mass(a, box(-29, -134, 29, -52, 14), SUIT, 9, () => a.flat(at('M-40 -78L40 -78L40 -66L-40 -66Z'), coral.base));
    mass(a, box(-37, -56, 37, 44, 14), SUIT, 10, () => a.flat(at('M-50 22L50 22L50 32L-50 32Z'), blue.base));
    mass(a, at(oval(0, 80, 46, 42)), STEEL, 8);
    const pane = (x: number, y: number, r: number) => {
      const [px, py] = spot(at, x, y);
      a.dot(px, py, r + 4, r + 4, STEEL.shade);
      a.ball(px, py, r, r, { ...sky, light: '#FFFFFF' }, { shade: 0.12, gloss: false });
      a.shine(px - r * 0.3, py - r * 0.35, r * 0.34, r * 0.2, -35, 0.95);
    };
    pane(0, -108, 10);
    pane(0, -20, 16);
    pane(0, 80, 20);
    pane(-54, 80, 10);
    pane(54, 80, 10);
    // A capsule is docked below.
    mass(a, box(-15, 118, 15, 132, 4), NIGHT, 3);
    mass(a, at('M-20 128L20 128L38 166C40 174 34 178 26 178L-26 178C-34 178 -40 174 -38 166Z'), STEEL, 7, () => a.flat(at('M-50 164L50 164L50 190L-50 190Z'), NIGHT.base));
    pane(0, 148, 8);
  }),
];
