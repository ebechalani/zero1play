/**
 * Parts of the body. Friendly and clean, on warm skin, with a little of what lies around them.
 */
import { object } from '../define.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { mass } from './nature.ts';
import { blob, BLUSH, ellipse, INK, RAMPS, roundRect, type Art, type Ramp } from '../../../art/src/kit.ts';

const SKIN = RAMPS.skinTan;
const HAIR: Ramp = { light: '#8F5E45', base: '#5E3829', deep: '#42251D', shade: '#2C1713' };

/** A finger: it grows from (x, y) towards `angle` (0 is up), and is `base` and `tip` wide on each side of its middle. */
interface Finger {
  x: number;
  y: number;
  angle: number;
  length: number;
  base: number;
  tip: number;
}

const spot = ({ x, y, angle }: Finger, along: number, side: number): Point => [
  round(x + Math.sin(rad(angle)) * along + Math.cos(rad(angle)) * side),
  round(y - Math.cos(rad(angle)) * along + Math.sin(rad(angle)) * side),
];

/** The outline of a finger from the left of its foot, around the tip, to the right of its foot. */
function around(f: Finger): string {
  const p = (along: number, side: number) => spot(f, along, side).join(' ');
  const neck = f.length - f.tip;
  const reach = f.length + f.tip * 0.33;
  return `${p(0, -f.base)}C${p(neck * 0.35, -f.base - 1)} ${p(neck * 0.6, -f.tip - 3)} ${p(neck, -f.tip)}C${p(reach, -f.tip)} ${p(reach, f.tip)} ${p(neck, f.tip)}C${p(neck * 0.6, f.tip + 3)} ${p(neck * 0.35, f.base + 1)} ${p(0, f.base)}`;
}

/** A soft fold in the skin: a shaded line with light along its lower edge. */
function fold(a: Art, d: string, width: number, opacity = 0.7) {
  a.line(put(d, width * 0.35, width * 0.45), SKIN.light, width * 0.7, opacity * 0.7);
  a.line(d, SKIN.deep, width, opacity);
}

export default [
  object('eye', (a) => {
    const iris: Ramp = { light: '#B87443', base: '#8A4F2D', deep: '#54301F', shade: '#3E2018' };
    // Lids and brow bone.
    const socket = 'M34 330C23 311 22 282 30 262C76 146 164 84 268 84C380 84 440 160 484 254C493 274 486 302 476 322C430 412 352 462 256 462C160 462 86 420 34 330Z';
    mass(a, socket, SKIN, 14, () => {
      a.dot(250, 142, 190, 60, glow(a, SKIN.light, 0.7));
      fold(a, 'M84 238C132 166 196 142 266 142C340 142 398 178 434 234', 8, 0.55);
      a.dot(256, 432, 170, 36, glow(a, SKIN.light, 0.6));
    });
    const lash = (x: number, y: number, angle: number, length: number) => a.flat(put('M-8 -11C26 -14 62 -10 100 -30C104 -32 106 -27 103 -24C74 10 26 15 -8 10Z', x, y, angle, length / 100), HAIR.deep);
    for (const [x, y, angle, length] of [[366, 200, -54, 58], [406, 226, -42, 66], [438, 258, -28, 70]] as const) lash(x, y, angle, length);
    const open = 'M58 306C104 222 180 176 264 176C352 176 422 228 456 292C414 370 342 412 258 412C172 412 102 368 58 306Z';
    a.flat(open, a.linear([[0, '#FFFFFF'], [1, '#EEF2FF']]));
    a.clip(open, () => {
      a.dot(56, 308, 26, 22, '#F7A3A0', 0.9);
      const [x, y] = [258, 286];
      mass(a, ellipse(x, y, 116, 116), iris, 8, () => {
        a.dot(x + 12, y + 44, 96, 76, glow(a, '#F0B06A', 1));
        const rays = Array.from({ length: 20 }, (_, i) => `M${round(x + 66 * Math.cos(rad(i * 18)))} ${round(y + 66 * Math.sin(rad(i * 18)))}L${round(x + 92 * Math.cos(rad(i * 18)))} ${round(y + 92 * Math.sin(rad(i * 18)))}`);
        a.line(rays.join(''), '#54301F', 6, 0.18);
      });
      a.dot(x, y, 60, 60, INK);
      // The lid throws a little shade on the eye.
      a.raw(`<path fill="#3B4A86" fill-rule="evenodd" opacity=".25" transform="translate(6 20)" d="M-99 -99H700V700H-99Z${open}"/>`);
      a.shine(216, 240, 27, 34, -24, 1);
      a.shine(304, 338, 12, 13, 0, 0.85);
    });
    // The upper lashes run together to one line, thicker towards the outside.
    a.flat('M46 314C94 218 178 161 264 161C360 161 432 214 470 290C474 300 462 306 454 298C414 238 346 191 264 189C182 189 116 238 68 308C58 320 42 322 46 314Z', HAIR.deep);
    mass(a, 'M104 118C94 106 98 92 110 82C160 44 230 28 302 34C364 40 410 62 434 92C444 106 434 116 420 110C354 80 214 78 134 122C122 130 112 128 104 118Z', HAIR, 7, () => {
      a.line('M150 88L172 70M190 74L214 58M232 66L256 52M276 64L298 52M318 68L340 58', HAIR.light, 7, 0.4);
    });
  }),

  object('ear', (a) => {
    // A slice of the head, smaller than the ear: hair above, cheek below.
    const head = 'M196 84C256 84 300 150 300 256C300 366 256 430 196 430C118 430 58 362 58 258C58 152 118 84 196 84Z';
    const ear = 'M200 196C190 98 250 32 332 32C414 32 468 96 466 180C464 250 430 292 406 342C388 388 374 480 292 480C238 480 208 448 206 402Z';
    mass(a, head, SKIN, 13, () => {
      a.dot(126, 354, 44, 31, BLUSH, 0.24);
      const hair = 'M0 0L420 0L420 330L212 330C202 354 184 358 176 338C170 322 166 306 164 288C150 304 130 304 118 286C106 300 84 300 72 280C60 288 48 286 36 278Z';
      a.flat(put(hair, 0, 11), SKIN.deep, 0.5);
      a.clip(hair, () => {
        mass(a, head, HAIR, 13);
        a.line('M100 146C78 186 74 228 84 262M146 116C118 170 114 226 128 266M192 104C164 150 158 224 176 300', HAIR.light, 9, 0.45);
      });
      a.flat(put(ear, -13, 10), SKIN.shade, 0.4);
    });
    // The ear: a rolled rim, the groove behind it, a ridge, and the hollow with its little lid.
    mass(a, ear, SKIN, 15, () => {
      const groove = 'M244 242C226 168 246 82 326 78C392 76 422 128 418 182C414 236 384 268 366 312C354 344 350 378 322 394C290 410 256 396 244 360C236 334 238 308 256 290C250 276 248 258 244 242Z';
      a.flat(put(groove, 4, 6), SKIN.light, 0.95);
      a.flat(groove, a.linear([[0, SKIN.deep], [0.45, '#A3623F'], [1, SKIN.shade]], 120));
      a.clip(groove, () => a.dot(268, 318, 56, 68, glow(a, '#4F2A20', 0.85)));
      mass(a, 'M292 138C328 120 372 138 374 184C374 230 344 260 328 302C318 330 314 362 290 366C268 368 262 342 274 318C290 290 322 256 324 218C326 190 310 178 294 176C276 172 276 146 292 138Z', SKIN, 6);
      a.line('M305 150C330 141 354 156 357 186', '#FFFFFF', 7, 0.35);
      const lid = 'M190 260C218 252 250 262 260 292C268 320 252 348 224 350C210 350 198 346 190 340Z';
      a.flat(lid, SKIN.deep);
      a.clip(lid, () => a.flat(put(lid, -5, -7), SKIN.base));
      a.shine(238, 283, 9, 6, 30, 0.3);
    });
    a.line('M226 142C234 98 268 64 314 55', '#FFFFFF', 12, 0.55);
    a.line('M219 182L218 173', '#FFFFFF', 11, 0.45);
  }),

  object('nose', (a) => {
    // Seen half from the side: the lit bridge and tip, the wing on the far side of the light.
    const inside = '#7C4031';
    mass(a, blob([[266, 66], [304, 40], [346, 64], [366, 150], [394, 232], [438, 296], [458, 362], [428, 424], [372, 436], [320, 440], [262, 466], [188, 474], [108, 446], [60, 380], [68, 308], [126, 246], [194, 194], [240, 132]], 0.95), SKIN, 16, () => {
      a.flat('M330 20C322 120 300 190 262 250C290 290 300 330 292 400L480 480L500 200Z', a.linear([[0, SKIN.deep, 0], [0.5, SKIN.deep, 0.35], [1, SKIN.deep, 0.5]], 10));
      a.dot(164, 350, 122, 112, glow(a, '#F9BC95', 1));
      fold(a, 'M346 290C312 304 298 344 316 384', 11, 0.65);
      for (const d of ['M232 430C232 400 292 384 316 410C312 436 258 452 232 430Z', 'M116 430C122 410 158 410 172 430C160 450 128 450 116 430Z']) {
        a.flat(put(d, 2, 6), SKIN.light, 0.7);
        a.flat(d, a.linear([[0, '#5E2E24'], [1, inside]]));
      }
    });
    a.shine(118, 316, 27, 36, 36, 0.8);
    a.shine(90, 374, 8, 12, 10, 0.5);
    a.line('M282 92C272 142 244 188 204 224', '#FFFFFF', 15, 0.4);
  }),

  object('mouth', (a) => {
    const lips: Ramp = { light: '#FFB9AC', base: '#EE7674', deep: '#CB4C60', shade: '#93304C' };
    mass(a, 'M32 192C31 174 38 164 54 159C106 143 146 112 202 112C226 112 242 124 256 132C270 124 286 112 310 112C366 112 406 143 458 159C474 164 481 174 480 192C472 316 384 410 256 410C128 410 40 316 32 192Z', lips, 14, () => {
      a.dot(226, 384, 120, 26, glow(a, '#FFD5CB', 0.8), 1, 4);
    });
    const open = 'M76 196C140 190 200 172 256 180C312 172 372 190 436 196C420 292 346 350 256 350C166 350 92 292 76 196Z';
    a.flat(put(open, 0, 3), lips.shade, 0.7);
    a.flat(open, '#7A1D3F');
    a.clip(open, () => {
      mass(a, ellipse(256, 372, 118, 86), { light: '#FFB3BF', base: '#FF8398', deep: '#E25A7C', shade: '#A92B55' }, 8, () => a.line('M256 304L256 350', '#D14E70', 7, 0.6));
      const teeth = 'M60 160L452 160L440 212C404 246 330 254 256 254C182 254 108 246 72 212Z';
      a.flat(put(teeth, 0, 8), '#4E0F2C', 0.45);
      a.flat(teeth, a.linear([[0, '#D5DEF7'], [0.42, '#FFFFFF'], [1, '#FFFFFF']]));
      a.line('M256 178L256 250M204 180L206 248M308 180L306 248M154 186L160 242M358 186L352 242', '#D5DEF7', 4, 0.9);
    });
    a.shine(160, 150, 30, 8, -20, 0.6);
    a.shine(204, 382, 34, 8, 8, 0.65);
  }),

  object('hand', (a) => {
    const fingers: Finger[] = [
      { x: 180, y: 272, angle: -16, length: 156, base: 32, tip: 29 },
      { x: 243, y: 250, angle: -4, length: 184, base: 32, tip: 29 },
      { x: 306, y: 252, angle: 7, length: 170, base: 32, tip: 29 },
      { x: 364, y: 279, angle: 19, length: 134, base: 29, tip: 26 },
    ];
    const thumb: Finger = { x: 178, y: 360, angle: -54, length: 150, base: 40, tip: 32 };
    let d = `M${around(fingers[0])}`;
    for (let i = 1; i < 4; i++) d += `C${spot(fingers[i - 1], -16, fingers[i - 1].base).join(' ')} ${spot(fingers[i], -16, -fingers[i].base).join(' ')} ${around(fingers[i])}`;
    d += `C${spot(fingers[3], -46, 31).join(' ')} 372 390 352 446L352 480L198 480L198 440C190 428 ${spot(thumb, -26, -thumb.base).join(' ')} ${around(thumb)}C${spot(thumb, -30, thumb.base).join(' ')} ${spot(fingers[0], -50, -fingers[0].base - 2).join(' ')} ${spot(fingers[0], 0, -fingers[0].base).join(' ')}Z`;
    a.group('translate(8 -32) scale(1.05)', () => {
      mass(a, d, SKIN, 13, () => {
        a.dot(214, 372, 76, 80, glow(a, SKIN.light, 0.9));
        a.dot(348, 366, 44, 84, glow(a, SKIN.light, 0.5));
        for (const f of [...fingers, thumb]) {
          a.dot(...spot(f, f.length - f.tip, 0), f.tip * 0.95, f.tip * 1.05, glow(a, '#FFD9B8', 0.75));
          for (const share of f === thumb ? [0.54] : [0.36, 0.66]) {
            const w = f.base * 0.46;
            a.line(`M${spot(f, f.length * share, -w).join(' ')}Q${spot(f, f.length * share - 6, 0).join(' ')} ${spot(f, f.length * share, w).join(' ')}`, SKIN.deep, 5, 0.45);
          }
        }
        a.line('M194 316C232 326 258 366 252 416M180 304C230 304 284 324 330 354M226 288C262 308 312 308 358 298', SKIN.deep, 6, 0.5);
      });
      mass(a, roundRect(174, 428, 200, 58, 26), RAMPS.turquoise, 10);
      a.shine(214, 442, 22, 5, 0, 0.6);
    });
  }),

  object('foot', (a) => {
    mass(a, 'M290 84L424 84L420 232C424 288 464 326 464 388C464 438 438 462 400 462C346 462 324 444 274 450C224 458 164 464 112 450C74 440 62 406 86 380C136 340 200 326 248 280C280 250 292 190 290 84Z', SKIN, 14, () => {
      a.dot(210, 352, 116, 34, glow(a, SKIN.light, 0.7), 1, -28);
      a.dot(320, 170, 34, 90, glow(a, SKIN.light, 0.5));
      // The ankle bone.
      a.dot(396, 298, 40, 36, glow(a, SKIN.deep, 0.7));
      a.dot(386, 284, 34, 31, glow(a, SKIN.light, 1));
    });
    // The big toe is furthest away, the small one closest.
    for (const [x, y, rx, ry] of [[100, 394, 60, 52], [156, 417, 41, 37], [199, 429, 36, 32], [238, 438, 32, 28], [273, 445, 29, 24]] as const) {
      const [nx, ny] = [x - rx * 0.4, y - ry * 0.3];
      const nail = (s: number) => put(blob([[-0.8, -0.75], [0.5, -0.95], [0.95, 0.1], [0.45, 0.95], [-0.7, 0.85], [-1, 0.05]].map(([u, v]): Point => [round(nx + u * rx * 0.34 * s), round(ny + v * ry * 0.42 * s)]), 0.9), 0, 0);
      mass(a, ellipse(x, y, rx, ry), SKIN, 6, () => {
        a.flat(put(nail(1.08), 2, 3), SKIN.deep, 0.55);
        a.flat(nail(1), a.linear([[0, '#FFF1EA'], [1, '#FFD3C2']], 50));
      });
    }
    mass(a, roundRect(262, 34, 190, 68, 26), RAMPS.blue, 11);
    a.shine(304, 50, 24, 6, 0, 0.6);
  }),
];
