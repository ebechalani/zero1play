/**
 * Clothes. One picture is one thing (socks and gloves are one pair), so that they can also be counted.
 */
import { object } from '../define.ts';
import { bands, flip, limb, move, outline, oval, over } from './animals-wild.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { bars, dusk, facet, mass } from './nature.ts';
import { arc, bar, bow, stitches, thick, wall } from './toys-music.ts';
import { mix, RAMPS, type Art, type Ramp } from '../../../art/src/kit.ts';

/**
 * Several parts as one soft body: there is no edge where they meet, and one light falls on all of them.
 * `patches` are areas of another colour that take the same light and shade. `marks` lie on top.
 */
function fuse(a: Art, parts: string[], paint: Ramp, px: number, marks?: () => void, patches: [string, Ramp][] = []) {
  over(a, parts, () => {
    a.flat('M0 0H512V512H0Z', paint.deep);
    for (const [d, patch] of patches) a.flat(d, patch.deep);
    const steps: [number, (r: Ramp) => string][] = [[0.55, (r) => mix(r.deep, r.base, 0.55)], [1, (r) => r.base]];
    for (const [reach, tone] of steps) {
      const moved = parts.map((part) => move(part, -px * reach, -px * reach * 1.15));
      if (!patches.length) for (const part of moved) a.flat(part, tone(paint));
      else over(a, moved, () => {
        a.flat('M0 0H512V512H0Z', tone(paint));
        for (const [d, patch] of patches) a.flat(d, tone(patch));
      });
    }
    marks?.();
  });
}

/** Soft folds in cloth: thin at both ends. Every fold is a list of points with half of its width. */
const folds = (a: Art, list: Parameters<typeof limb>[0][], color: string, opacity = 0.35) => a.flat(list.map((spine) => limb(spine)).join(''), color, opacity);

export default [
  object('hat', (a) => {
    const { coral } = RAMPS;
    const straw: Ramp = { light: '#FFF0B4', base: '#FBCB45', deep: '#E89A26', shade: '#B96A1C' };
    const at = (d: string) => put(d, 254, 314, -7);
    // The brim swings up and down a little.
    const brim = outline([[-238, -4], [-206, -62], [-110, -98], [4, -102], [120, -104], [212, -72], [240, -8], [204, 56], [110, 98], [0, 104], [-112, 104], [-208, 62]]);
    const ring = (share: number) => at(put(brim, 0, -8 * (1 - share), 0, share));
    thick(a, at(brim), [3, 13], straw);
    mass(a, at(brim), straw, 9, () => {
      a.line([0.9, 0.79, 0.68, 0.57].map(ring).join(''), straw.deep, 4, 0.5);
      // Short blades of straw between the rings, half a step further in every ring.
      const blades = [0.95, 0.845, 0.735, 0.625].map((share, row) => Array.from({ length: 30 }, (_, i) => {
        const t = rad(i * 12 + (row % 2) * 6);
        const [x, y] = [Math.cos(t) * 238, Math.sin(t) * 104];
        return at(`M${round(x * (share - 0.022))} ${round(y * (share - 0.022) - 8 * (1 - share))}L${round(x * (share + 0.022) + 5)} ${round(y * (share + 0.022) - 8 * (1 - share))}`);
      }).join('')).join('');
      a.line(blades, straw.deep, 3, 0.45);
      a.dot(...spot(at, 14, 6), 164, 76, glow(a, straw.shade, 0.8), 1, -7);
    });
    // Crown with rows of woven straw.
    const crown = 'M-120 -18C-116 -86 -110 -134 -90 -164C-70 -192 -32 -202 0 -202C32 -202 70 -192 90 -164C110 -134 116 -86 120 -18C120 6 66 27 0 27C-66 27 -120 6 -120 -18Z';
    mass(a, at(crown), straw, 13, () => {
      const rows = [[-84, 114], [-108, 110], [-132, 104], [-156, 93], [-179, 71]];
      a.line(rows.map(([y, r]) => at(arc(0, y, r, r * 0.36, 0, 180))).join(''), straw.deep, 4, 0.5);
      a.line(rows.slice(0, 4).map(([y, r], row) => Array.from({ length: 11 }, (_, i) => {
        const t = rad(14 + i * 15 + (row % 2) * 7);
        const [x, low] = [r * 0.98 * Math.cos(t), y + r * 0.36 * Math.sin(t) - 7];
        return at(`M${round(x + 2)} ${round(low)}L${round(x * 0.985 - 2)} ${round(low - 9)}`);
      }).join('')).join(''), straw.deep, 3, 0.45);
    });
    // Ribbon and bow.
    mass(a, at(wall(0, -64, -20, 115.5, 42, 121, 46)), coral, 7);
    bow(a, ...spot(at, 76, -4), 66, -14, coral, 5);
    a.shine(...spot(at, -66, -146), 28, 12, -46, 0.75);
    a.shine(...spot(at, -90, -98), 6, 11, 10, 0.6);
  }),

  object('shirt', (a) => {
    const { leaf, lime } = RAMPS;
    const green: Ramp = { ...leaf, light: '#A9E07C' };
    const trim: Ramp = { ...lime, light: '#F0FAB0', base: '#C2E45C', deep: '#86BC3E' };
    // Inside of the back, with a small tag.
    a.flat('M172 86C204 68 308 68 340 86L330 150L182 150Z', leaf.shade);
    bars(a, [['M184 88C206 80 306 80 328 88', 22]], { ...trim, light: trim.base, base: trim.deep, deep: leaf.deep });
    mass(a, bar(238, 94, 36, 22, 5), { light: '#FFFFFF', base: '#FFF9EC', deep: '#E2D3B4', shade: '#BFA878' }, 2);
    // Sleeves, then the front.
    const sleeve = 'M330 84L386 100C426 112 456 158 492 230C496 238 494 246 486 250L424 283C416 287 408 285 404 277L370 220Z';
    for (const side of [sleeve, flip(sleeve, 256)]) {
      const turn = (d: string) => (side === sleeve ? d : flip(d, 256));
      mass(a, side, green, 9, () => {
        a.line(turn('M500 232L394 288'), trim.base, 34);
        a.line(turn('M486 210L380 266'), leaf.shade, 4, 0.35);
        dusk(a, side, 9, trim.deep, 0.4);
      });
    }
    const front = 'M190 80C198 126 224 148 256 148C288 148 314 126 322 80L388 101C378 146 378 186 382 224L388 428C388 444 380 454 366 456C300 465 212 465 146 456C132 454 124 444 124 428L130 224C134 186 134 146 124 101Z';
    mass(a, front, green, 13, () => {
      a.line('M110 326C210 338 302 338 402 326', trim.base, 26);
      a.line('M110 358C210 370 302 370 402 358', '#FFFFFF', 11, 0.95);
      dusk(a, front, 13, leaf.shade, 0.22);
      stitches(a, 'M128 434C212 445 300 445 384 434', leaf.shade, 3.5, 9, 9, 0.5);
      a.flat('M388 101C378 146 378 186 382 224L372 230C366 186 368 146 380 98ZM124 101C134 146 134 186 130 224L138 230C144 186 142 146 132 98Z', leaf.deep, 0.4);
      folds(a, [[[134, 236, 1], [166, 262, 6], [212, 268, 1]], [[378, 236, 1], [346, 330, 6], [352, 408, 1]], [[140, 316, 1], [164, 372, 6], [158, 420, 1]]], leaf.deep, 0.42);
    });
    bars(a, [['M184 88C194 130 222 152 256 152C290 152 318 130 328 88', 24]], trim);
    // A pocket.
    const pocket = facet([[278, 216, 8], [350, 216, 8], [350, 278, 16], [314, 302, 10], [278, 278, 16]]);
    a.flat(move(pocket, 3, 5), leaf.shade, 0.35);
    mass(a, pocket, green, 5, () => {
      a.line('M270 224L360 224', trim.base, 18);
      stitches(a, 'M286 240L286 275L314 293L342 275L342 240', leaf.shade, 3, 7, 7, 0.5);
    });
  }),

  object('shoe', (a) => {
    const { blue, yellow } = RAMPS;
    const cloth: Ramp = { ...blue, light: '#86AEFF', base: '#2B6BF0' };
    const rubber: Ramp = { light: '#FFFFFF', base: '#F0F4FF', deep: '#B4C3EC', shade: '#8593C4' };
    const flap: Ramp = { ...blue, light: '#C9DBFF', base: '#7FA9FB', deep: '#4C7EE6' };
    // The lining of the far side, then the tongue.
    a.flat('M70 196C76 168 130 148 176 150C214 152 244 166 262 190L200 262L110 250Z', blue.shade);
    a.line('M84 180C112 158 160 150 190 154C210 157 224 162 236 170', blue.deep, 17);
    const tongue = outline([[204, 178, 0.5], [210, 122], [236, 88], [274, 90], [304, 126], [338, 168], [368, 204], [400, 240, 0.5], [340, 270], [262, 210]]);
    mass(a, tongue, flap, 9, () => a.line('M208 130C232 108 262 102 298 116', flap.deep, 4, 0.6));
    // The near side.
    const collar = 'C102 206 122 220 152 220C188 220 208 194 236 162';
    const upper = `M52 358C38 322 36 280 44 240C48 212 56 196 74 188${collar}C244 154 254 156 262 166C296 208 334 238 376 240C432 244 472 292 478 358C400 374 120 374 52 358Z`;
    mass(a, upper, cloth, 12, () => {
      a.flat('M0 140L100 150C124 220 132 290 122 390L0 390Z', blue.deep, 0.7);
      a.line('M44 366C30 322 28 280 36 240C42 212 54 196 74 184', yellow.base, 34);
      stitches(a, 'M118 212C130 258 134 306 129 350', flap.light, 3.5, 8, 9, 0.7);
      a.line('M250 180C274 210 306 242 352 262', blue.deep, 40, 0.75);
      stitches(a, 'M212 220C244 252 288 286 352 300', flap.light, 3.5, 8, 9, 0.7);
      dusk(a, upper, 12, blue.shade, 0.2);
      a.clip('M404 200C362 254 358 320 374 390L520 390L520 200Z', () => {
        mass(a, upper, rubber, 10);
        a.line('M404 200C362 254 358 320 374 390', rubber.deep, 9, 0.8);
      });
    });
    bars(a, [[`M74 190${collar}`, 21]], cloth);
    // Laces run from hole to hole across the tongue, and end in a bow.
    const holes: Point[] = [[254, 192], [280, 220], [310, 244], [344, 260]];
    a.clip(`${upper}${tongue}`, () => {
      for (const [i, [x, y]] of holes.entries()) {
        if (i) a.line(`M${x} ${y}C${x - 2} ${y - 24} ${x + 2} ${y - 48} ${x + 14} ${y - 66}`, rubber.shade, 13);
        a.dot(x, y, 9, 9, blue.shade);
      }
      for (const [x, y] of holes) bars(a, [[`M${x} ${y}C${x + 16} ${y - 18} ${x + 38} ${y - 26} ${x + 96} ${y - 27}`, 14]], rubber);
    });
    bars(a, [['M244 164C222 184 212 206 216 232', 12], ['M256 166C262 188 258 212 244 236', 12]], rubber);
    bars(a, [['M250 160C222 122 172 126 172 152C172 178 220 182 250 160', 12], ['M250 160C262 118 306 104 318 126C328 148 288 168 250 160', 12]], rubber);
    mass(a, bar(238, 148, 27, 25, 10), rubber, 4);
    // Sole.
    const sole = outline([[36, 360], [58, 342], [120, 348], [250, 358], [370, 354], [446, 336], [484, 342], [482, 374], [446, 400], [360, 408], [240, 403], [110, 408], [54, 402], [36, 384]]);
    mass(a, sole, rubber, 8, () => a.line('M20 374C110 380 200 386 300 384C380 382 440 368 500 348', yellow.base, 9));
  }),

  object('socks', (a) => {
    const { pink } = RAMPS;
    const wool: Ramp = { ...pink, light: '#FFD0E4', base: '#FF90BD' };
    const sock = (x: number, y: number, turn: number, behind = false) => {
      const at = (d: string) => put(d, x, y, turn, 1.02);
      const spine: [number, number, number][] = [[0, 78, 59], [0, 172, 58], [-8, 238, 65], [-68, 298, 62], [-158, 338, 55]];
      const parts = [limb(spine), oval(3, 262, 60, 56)].map(at);
      const white: Ramp = { light: '#FFFFFF', base: '#FFF8FB', deep: '#F3BFD6', shade: '#D98CB2' };
      const rose: Ramp = { light: pink.base, base: '#EE68A3', deep: '#C94488', shade: pink.shade };
      fuse(a, parts, wool, 11, () => {
        a.dot(...spot(at, -30, 96), 62, 96, glow(a, '#FFFFFF', 0.45));
        a.dot(...spot(at, -130, 300), 84, 46, glow(a, '#FFFFFF', 0.5), 1, -30);
      }, [
        [at(bands(spine, [[0.12, 0.3], [0.46, 0.64], [0.8, 0.98]])), white],
        [at(oval(42, 288, 68, 62, -30)), rose],
        ...(behind ? [] : [[at(oval(-200, 348, 82, 92, 24)), rose] as [string, Ramp]]),
      ]);
      const cuff = `${wall(0, 0, 58, 65, 18, 64, 18)}${oval(0, 0, 65, 18)}`;
      mass(a, at(cuff), wool, 6, () => {
        a.line(at([20, 40, 60, 80, 100, 120, 140, 160].map((t) => {
          const [cx, sy] = [Math.cos(rad(t)) * 64, Math.sin(rad(t)) * 18];
          return `M${round(cx)} ${round(sy + 9)}L${round(cx)} ${round(sy + 51)}`;
        }).join('')), pink.deep, 4, 0.5);
      });
      a.flat(at(oval(0, 1, 54, 12)), pink.shade);
    };
    sock(410, 46, 8, true);
    sock(236, 70, -3);
  }),

  object('gloves', (a) => {
    const { red } = RAMPS;
    const wool: Ramp = { ...red, light: '#FFA398', base: '#F04B4C' };
    // The backs of a left and a right hand: the thumbs point to each other.
    for (const side of [-1, 1]) {
      const at = (d: string) => put(side < 0 ? d : flip(d), 256 + side * 120, 382, side * 5, 1);
      const fingers: [number, number, number][][] = [
        [[-34, -44, 24], [-45, -118, 24], [-80, -214, 20]],
        [[-20, -150, 23], [-36, -264, 21]],
        [[16, -150, 23], [14, -284, 21.5]],
        [[44, -134, 24], [62, -256, 20.5]],
      ];
      const palm = outline([[-54, 8], [54, 8], [74, -30], [102, -74], [122, -120], [126, -148], [110, -166], [90, -152], [80, -120], [66, -104, 0.6], [68, -150], [0, -170], [-60, -150], [-62, -104], [-58, -40]]);
      fuse(a, [...fingers.map((finger) => limb(finger)), palm].map(at), wool, 9, () => {
        a.dot(...spot(at, side * 26, -110), 110, 130, glow(a, wool.light, 0.85));
        for (const finger of fingers) {
          const [[bx, by], [x, y, half]] = finger.slice(-2);
          const k = side * half * 0.36;
          a.line(at(`M${round(x + k)} ${round(y + 3)}L${round(x + (bx - x) * 0.4 + k)} ${round(y + (by - y) * 0.4)}`), '#FFFFFF', 7, 0.4);
        }
        // Knitting: columns of small stitches on the back of the hand.
        const knit = [-128, -112, -96, -80, -64, -48, -32].flatMap((y) => [-45, -27, -9, 9, 27, 45].map((x) => `M${x - 6} ${y - 6}L${x} ${y + 3}L${x + 6} ${y - 6}`)).join('');
        a.line(at(knit), red.deep, 3.6, 0.42);
      });
      mass(a, at(bar(-62, -12, 124, 92, 18)), wool, 8, () => {
        a.line(at('M-90 34L90 34'), '#FFF3DC', 22);
        a.line(at([-46, -28, -10, 10, 28, 46].map((x) => `M${x} 0L${x} 68`).join('')), red.deep, 5, 0.5);
      });
    }
  }),
];

/** Where a point of the turned drawing lies on the canvas. */
function spot(at: (d: string) => string, x: number, y: number): Point {
  const [px, py] = at(`${x} ${y}`).split(' ').map(Number);
  return [px, py];
}

