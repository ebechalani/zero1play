/**
 * Safe on the internet: the things that protect, and the things to protect.
 */
import { object } from '../define.ts';
import { GOLD } from './care.ts';
import { put, rad, round } from './fruits.ts';
import { dusk, facet, mass } from './nature.ts';
import { heart, inset, rounded } from './shapes.ts';
import { ellipse, RAMPS, roundRect, star, type Art, type Ramp } from '../../../art/src/kit.ts';

/** Light metal that still has an edge on white paper. */
const STEEL: Ramp = { light: '#FFFFFF', base: '#DCE6FC', deep: '#A3B5EA', shade: '#7E90CF' };
const PAPER: Ramp = { light: '#FFFFFF', base: '#E6F1FF', deep: '#A9C8F2', shade: '#7C9FD8' };

/** The classic shield. `k` makes it smaller around its middle. */
const crest = (k = 1) => put('M0 -224C40 -194 96 -180 160 -180C178 -180 188 -170 188 -152C190 10 150 150 18 218C6 224 -6 224 -18 218C-150 150 -190 10 -188 -152C-188 -170 -178 -180 -160 -180C-96 -180 -40 -194 0 -224Z', 256, 256 + 6 * (1 - k), 0, k);

/** A key. Its ring lies at (x, y) and it points towards `angle`. */
function key(a: Art, x: number, y: number, angle: number, size: number, flip = 1) {
  const at = (d: string) => put(d, x, y, angle, size, flip);
  /** A circle. With `turn` -1 it runs the other way round and becomes a hole. */
  const circle = (r: number, turn = 1) => {
    const k = r * 0.552 * turn;
    const v = r * turn;
    return `M${-r} 0C${-r} ${-k} ${-r * 0.552} ${-v} 0 ${-v}C${r * 0.552} ${-v} ${r} ${-k} ${r} 0C${r} ${k} ${r * 0.552} ${v} 0 ${v}C${-r * 0.552} ${v} ${-r} ${k} ${-r} 0Z`;
  };
  mass(a, at(facet([[44, -16, 4], [212, -16, 15], [212, 50, 11], [178, 50, 11], [178, 16, 4], [156, 16, 4], [156, 42, 11], [122, 42, 11], [122, 16, 4], [44, 16, 4]])), GOLD, 6);
  mass(a, at(circle(64) + circle(27, -1)), GOLD, 9);
  a.line(at('M52 -5L140 -5'), '#FFFFFF', 7, 0.5);
}

export default [
  object('shield', (a) => {
    mass(a, crest(), { ...STEEL, light: '#F3F7FF', base: '#D3DFFA' }, 16);
    a.flat(put(crest(0.865), 2, 4), STEEL.shade);
    mass(a, crest(0.84), RAMPS.blue, 11, () => a.clip('M256 0L512 0L512 512L256 512Z', () => mass(a, crest(0.84), RAMPS.purple, 11)));
    a.line('M83 122C83 196 91 258 111 314', '#FFFFFF', 9, 0.95);
    a.line('M124 142C126 206 136 256 156 298M166 320L170 327', '#FFFFFF', 13, 0.5);
    const badge = star(256, 244, 112, 54, 5, -90, 0.32);
    a.flat(put(badge, 5, 12), '#1E2F86', 0.4);
    mass(a, badge, GOLD, 10);
    a.shine(232, 204, 8, 21, 22, 0.85);
  }),

  object('padlock', (a) => {
    const { metal } = RAMPS;
    a.tube('M158 260V166C158 36 354 36 354 166V260', 60, metal);
    for (const x of [158, 354]) mass(a, roundRect(x - 46, 196, 92, 44, 16), { ...GOLD, light: GOLD.base, base: GOLD.deep, deep: GOLD.shade }, 6);
    const body = roundRect(62, 218, 388, 266, 68);
    mass(a, body, GOLD, 18, () => {
      for (const x of [104, 408]) {
        a.dot(x + 1.5, 262, 11, 11, GOLD.light, 0.9);
        a.dot(x, 260, 11, 11, GOLD.deep);
      }
    });
    const hole = 'M256 288C282 288 303 309 303 334C303 351 294 364 281 372L293 418C295 427 289 433 280 433L232 433C223 433 217 427 219 418L231 372C218 364 209 351 209 334C209 309 230 288 256 288Z';
    a.flat(put(hole, 4, 7), GOLD.light);
    a.flat(put(hole, -2, -3), GOLD.shade);
    a.flat(hole, a.linear([[0, '#141C42'], [1, '#34437F']]));
    a.line('M96 330L96 372M96 398L96 399', '#FFFFFF', 13, 0.65);
  }),

  object('password', (a) => {
    const { purple, ink } = RAMPS;
    mass(a, roundRect(22, 74, 468, 214, 70), purple, 16);
    const slot = roundRect(56, 108, 400, 146, 46);
    a.flat(slot, purple.shade);
    a.clip(slot, () => a.flat(roundRect(60, 117, 420, 160, 46), a.linear([[0, '#EEF2FF'], [0.4, '#FFFFFF']])));
    a.line('M70 116C82 98 98 92 122 92L196 92M222 92L223 92', '#FFFFFF', 11, 0.75);
    for (let i = 0; i < 4; i++) a.ball(106 + i * 66, 182, 26, 26, ink);
    // The key lies on the field, so it throws a shadow.
    a.clip(roundRect(22, 74, 468, 214, 70), () => a.dot(407, 270, 68, 66, purple.shade, 0.45));
    key(a, 396, 254, 138, 1.19, -1);
  }),

  object('envelope', (a) => {
    const body = roundRect(24, 86, 464, 340, 40);
    mass(a, body, { ...PAPER, light: '#EAF4FF', base: '#CFE3FD' }, 14, () => {
      const low = 'M10 436L222 254C242 238 270 238 290 254L502 436Z';
      a.flat(put(low, 0, -9), PAPER.shade, 0.6);
      a.flat(low, a.linear([[0, '#FFFFFF'], [0.7, PAPER.base], [1, PAPER.base]]));
      dusk(a, body, 14, PAPER.shade, 0.35);
    });
    const flap = 'M30 128C16 104 36 86 62 86L450 86C476 86 496 104 482 128L290 296C270 312 242 312 222 296Z';
    a.clip(body, () => {
      a.flat(put(flap, 3, 15), PAPER.shade, 0.75);
      mass(a, flap, PAPER, 9);
    });
    a.line('M70 108L172 108M196 108L197 108', '#FFFFFF', 10, 0.95);
    // A wax seal with a heart.
    mass(a, ellipse(256, 284, 62, 62), RAMPS.coral, 9);
    a.dot(256, 284, 46, 46, RAMPS.coral.deep, 0.65);
    a.clip(ellipse(256, 284, 46, 46), () => a.dot(259, 288, 46, 46, RAMPS.coral.base));
    const love = heart(256, 260, 312, 28, 15.5, 6, 3)(0);
    a.group('translate(2 4)', () => a.flat(love, RAMPS.coral.shade, 0.6));
    mass(a, love, { light: '#FFFFFF', base: '#FFE9E5', deep: '#FFBDB6', shade: '#E0455A' }, 4);
  }),

  object('wifi', (a) => {
    const [cx, cy, w] = [256, 394, 27];
    const p = (radius: number, turn: number) => `${round(cx + radius * Math.sin(rad(turn)))} ${round(cy - radius * Math.cos(rad(turn)))}`;
    for (const [r, half] of [[284, 44], [193, 44], [103, 44]]) {
      mass(a, `M${p(r - w, -half)}A${w} ${w} 0 0 1 ${p(r + w, -half)}A${r + w} ${r + w} 0 0 1 ${p(r + w, half)}A${w} ${w} 0 0 1 ${p(r - w, half)}A${r - w} ${r - w} 0 0 0 ${p(r - w, -half)}Z`, RAMPS.blue, 11);
      const s = r + 12;
      const deg = (length: number) => (length / s) * 57.3;
      a.line(`M${p(s, -half + deg(4))}A${s} ${s} 0 0 1 ${p(s, -half + deg(4) + (r > 150 ? 24 : 26))}M${p(s, -half + deg(4) + (r > 150 ? 24 : 26) + deg(24))}L${p(s, -half + deg(5) + (r > 150 ? 24 : 26) + deg(24))}`, '#FFFFFF', 11, 0.7);
    }
    a.ball(cx, cy, 46, 46, 'blue');
  }),

  object('warning-sign', (a) => {
    const corners: [number, number][] = [[256, 6], [518, 459.8], [-6, 459.8]];
    const at = (depth: number) => rounded(inset(corners, depth), Math.max(10, 60 - depth));
    mass(a, at(0), RAMPS.ink, 15);
    a.flat(at(27), RAMPS.ink.shade);
    mass(a, at(31), GOLD, 12);
    // One and Zero.
    const bar = 'M224 192C222 172 236 160 256 160C276 160 290 172 288 192L279 300C278 314 269 322 256 322C243 322 234 314 233 300Z';
    a.flat(put(bar, 4, 7), GOLD.deep, 0.75);
    mass(a, bar, RAMPS.ink, 7);
    a.dot(260, 377, 32, 32, GOLD.deep, 0.75);
    a.ball(256, 370, 32, 32, 'ink');
    a.shine(243, 200, 5, 19, 3, 0.7);
    a.line('M202 128L134 246M121 268L120.5 269', '#FFFFFF', 11, 0.5);
  }),

  object('id-card', (a) => {
    const { turquoise, purple, metal, sky, blue } = RAMPS;
    // The ribbon goes around the neck; a metal ring holds the card.
    a.tube('M256 128C196 112 128 82 150 54C166 34 206 32 256 32C306 32 346 34 362 54C384 82 316 112 256 128', 24, purple);
    a.tube('M256 128V190', 22, metal, { gloss: false });
    const card = roundRect(22, 158, 468, 322, 44);
    mass(a, card, STEEL, 15);
    a.clip(card, () => a.clip('M0 100H512V246H0Z', () => {
      mass(a, card, turquoise, 15);
      a.flat('M0 240H512V246H0Z', turquoise.shade, 0.4);
    }));
    a.flat(roundRect(206, 180, 100, 26, 13), turquoise.shade);
    a.tube('M256 146V194', 22, metal);
    mass(a, ellipse(256, 128, 20, 18), metal, 5);
    mass(a, roundRect(58, 274, 148, 168, 26), sky, 7, () => {
      mass(a, 'M62 460C62 408 92 388 132 388C172 388 202 408 202 460Z', blue, 7);
      mass(a, ellipse(132, 340, 37, 40), blue, 7);
    });
    a.pill(236, 282, 212, 34, 'ink', { gloss: false });
    a.pill(236, 340, 178, 24, metal, { gloss: false });
    a.pill(236, 388, 134, 24, metal, { gloss: false });
    mass(a, star(424, 398, 32, 16, 5, -90, 0.32), GOLD, 4);
  }),
];
