/**
 * Places and travel: landmarks, buildings, and what goes into the bag of a traveller.
 * The helpers at the top are shared with the art supplies and the space pack.
 */
import { object } from '../define.ts';
import { glow, put, round, type Point } from './fruits.ts';
import { facet, mass } from './nature.ts';
import { Art, blob, ellipse, mix, pathBox, RAMPS, roundRect, type Paint, type Ramp } from '../../../art/src/kit.ts';
import { smoothLine } from '../../../art/src/scenery.ts';
import { extrude } from '../../../art/src/islands/diorama.ts';
import { oval } from './animals-wild.ts';

export const GOLD: Ramp = { light: '#FFEDB0', base: '#FFC93F', deep: '#EF9420', shade: '#B9610F' };
export const NIGHT: Ramp = { light: '#7483C9', base: '#3A4890', deep: '#27326E', shade: '#171F48' };
export const STEEL: Ramp = { light: '#FFFFFF', base: '#D5DEF5', deep: '#9CABDA', shade: '#56639A' };

/** Like `mass`, for round things that stand upright: the shade runs down their right side only. */
export function upright(a: Art, d: string, paint: Paint, px: number, inside?: () => void) {
  const { w, h } = pathBox(d);
  a.solid(d, paint, { light: [-1, -0.12], shade: px / Math.min(w, h), inside });
}

/** The wall of a round tower around `x`: half width `r0` at its foot `y0`, `r1` at its top `y1`. Both ends curve, because we look down a little. */
export function wall(x: number, y0: number, r0: number, y1: number, r1: number, tilt = 0.16): string {
  const [b0, b1] = [r0 * tilt * 1.32, r1 * tilt * 1.32];
  return `M${x - r0} ${y0}C${x - r0} ${round(y0 + b0)} ${x + r0} ${round(y0 + b0)} ${x + r0} ${y0}L${x + r1} ${y1}C${x + r1} ${round(y1 + b1)} ${x - r1} ${round(y1 + b1)} ${x - r1} ${y1}Z`;
}

/** A rounded rectangle made of points, so that `put` can turn it. */
export const plate = (x: number, y: number, w: number, h: number, r: number) => facet([[x, y, r], [x + w, y, r], [x + w, y + h, r], [x, y + h, r]]);

/** A window or door with a round top that stands on (x, y). */
export function arch(x: number, y: number, w: number, h: number): string {
  const r = w / 2;
  return `M${x - r} ${y}L${x - r} ${y - h + r}C${x - r} ${round(y - h + r * 0.45)} ${round(x - r * 0.55)} ${y - h} ${x} ${y - h}C${round(x + r * 0.55)} ${y - h} ${x + r} ${round(y - h + r * 0.45)} ${x + r} ${y - h + r}L${x + r} ${y}Z`;
}

/** A point between two others. */
const between = ([ax, ay]: Point, [bx, by]: Point, t: number): Point => [round(ax + (bx - ax) * t), round(ay + (by - ay) * t)];

const line = (points: Point[]) => `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}`;

export default [
  object('map', (a) => {
    const { red, cream } = RAMPS;
    // Three panels. Their edges go away from us and come back, like a folding screen.
    const folds: Point[] = [[32, 176], [182, 218], [332, 176], [482, 218]];
    const height = 256;
    const outline = facet([...folds.map(([x, y], i): [number, number, number] => [x, y, i % 3 ? 2 : 12]), ...folds.map(([x, y], i): [number, number, number] => [x, y + height, i % 3 ? 2 : 12]).reverse()]);
    // The print is drawn flat, and each panel shows its part of it in its own direction.
    const print = new Art('map-print');
    const field = roundRect(48, 16, 418, 224, 8);
    print.clip(field, () => {
      print.flat(field, '#BDE58B');
      print.flat(blob([[60, 10], [170, 6], [210, 60], [150, 110], [80, 96], [40, 60]], 1), '#9FD774');
      print.flat(blob([[230, 150], [300, 120], [350, 160], [320, 230], [250, 236], [210, 200]], 1), '#9FD774');
      const sea = 'M480 120C440 118 424 150 392 168C356 186 352 220 330 250L480 250Z';
      print.line(sea, '#FFE9B4', 22);
      print.flat(sea, '#74C8F8');
      print.line('M196 6C176 44 226 66 236 98C246 134 214 150 236 184C252 206 300 212 344 226', '#74C8F8', 17);
      print.line('M44 60C96 74 120 118 176 118L300 92C348 80 372 40 372 8M176 118C166 160 130 186 124 244', '#FFFFFF', 10);
      for (const [x, y, s] of [[84, 58, 1], [112, 66, 0.8]] as const) {
        print.flat(put('M0 -34L26 10L-26 10Z', x, y, 0, s), '#8E9DCB');
        print.flat(put('M0 -34L9 -18L2 -13L-4 -18L-10 -17Z', x, y, 0, s), '#FFFFFF');
      }
      for (const [x, y, s] of [[276, 172, 1], [302, 190, 1.1], [74, 208, 1], [102, 224, 1.1], [258, 46, 1], [286, 60, 1.1]] as const) {
        print.line(`M${x} ${y}L${x} ${y - 14 * s}`, '#A8693F', 5);
        print.dot(x, y - 19 * s, 11 * s, 12 * s, '#3FA657');
        print.dot(x - 3 * s, y - 23 * s, 6 * s, 6 * s, '#7BCB62');
      }
      print.raw('<path d="M84 160C112 128 150 150 176 176S252 156 286 138S356 142 384 104" fill="none" stroke="#E8404F" stroke-width="11" stroke-linecap="round" stroke-dasharray="15 23"/>');
      print.dot(392, 112, 36, 11, '#1B6A5A', 0.42);
    });
    const id = a.def((key) => `<g id="${key}">${print.inner()}</g>`);
    a.flat(put(outline, 3, 9), '#C98F55');
    a.clip(outline, () => {
      a.flat(outline, '#FFEFCB');
      for (let i = 0; i < 3; i++) {
        const [[x0, y0], [x1, y1]] = [folds[i], folds[i + 1]];
        const slope = (y1 - y0) / (x1 - x0);
        const panel = `M${x0} ${y0 - 20}L${x1} ${y1 - 20}L${x1} ${y1 + 290}L${x0} ${y0 + 290}Z`;
        a.clip(panel, () => {
          a.raw(`<use href="#${id}" transform="matrix(1 ${slope} 0 1 0 ${round(y0 - slope * x0)})"/>`);
          // Panels that turn to the right lie in shade.
          a.flat(panel, i === 1 ? a.linear([[0, '#2B50C8', 0.27], [1, '#2B50C8', 0.12]], 0) : a.linear([[0, '#FFFFFF', 0.22], [0.6, '#FFFFFF', 0], [1, '#2B50C8', 0.05]], 0));
        });
      }
      a.line(`M182 218L182 474`, '#FFFFFF', 4, 0.8);
      a.line(`M332 176L332 432`, '#2B50C8', 4, 0.2);
    });
    // The pin.
    a.group('translate(4 0)', () => {
      mass(a, 'M386 308C382 308 379 305 377 300C358 254 298 206 298 126C298 76 338 36 386 36C434 36 474 76 474 126C474 206 414 254 395 300C393 305 390 308 386 308Z', red, 13);
      a.dot(388, 130, 40, 40, red.deep, 0.8);
      mass(a, ellipse(386, 126, 37, 37), cream, 5);
      a.shine(336, 88, 12, 25, 36, 0.75);
      a.shine(322, 132, 6, 10, 8, 0.55);
    });
  }),

  object('compass', (a) => {
    const { blue, red } = RAMPS;
    const [x, y] = [256, 288];
    a.ring(x, 52, 40, 38, 15, GOLD);
    mass(a, plate(230, 72, 52, 40, 12), GOLD, 6);
    mass(a, ellipse(x, y, 198, 198), GOLD, 17);
    a.dot(x, y, 170, 170, GOLD.deep);
    a.dot(x + 2, y + 3, 168, 168, a.linear([[0, '#D97D18'], [1, '#FFD766']], 50));
    const dial = ellipse(x, y, 157, 157);
    a.clip(dial, () => {
      a.flat(dial, '#D9BE93');
      a.dot(x + 7, y + 9, 156, 156, a.radial([[0, '#FFFFFF'], [0.6, '#FFFBF0'], [1, '#FFF0D4']], 0.6, 0.62, 0.6));
      // Two soft reflections on the glass.
      a.flat('M70 300L270 100L322 100L70 352ZM70 376L346 100L364 100L70 394Z', '#FFFFFF', 0.75);
      for (let i = 0; i < 24; i++) {
        const big = i % 6 === 0;
        if (!big) a.line(put(`M${i % 3 ? 138 : 130} 0L142 0`, x, y, i * 15), '#A9B7E2', i % 3 ? 4 : 6);
      }
      for (const [turn, color] of [[0, NIGHT.base], [90, NIGHT.base], [180, NIGHT.base], [270, red.base]] as const) a.line(put('M124 0L139 0', x, y, turn), color, 13);
      // A pale rose under the needle.
      const ray = (turn: number, reach: number, half: number, color: string) => {
        a.flat(put(`M0 0L${half} ${-half}L${reach} 0Z`, x, y, turn), color, 0.55);
        a.flat(put(`M0 0L${half} ${half}L${reach} 0Z`, x, y, turn), color, 0.95);
      };
      for (const turn of [45, 135, 225, 315]) ray(turn, 78, 15, '#F3DDB4');
      for (const turn of [0, 90, 180, 270]) ray(turn, 112, 20, '#EBCB92');
    });
    const needle = (d: string) => put(d, x, y, -58);
    a.flat(put(needle('M-128 0C-84 -18 -40 -32 0 -38C40 -32 84 -18 128 0C84 18 40 32 0 38C-40 32 -84 18 -128 0Z'), 6, 11), '#8E5A34', 0.32);
    a.flat(needle('M130 0C84 -18 40 -32 0 -38L0 0Z'), mix(red.base, red.light, 0.4));
    a.flat(needle('M130 0C84 18 40 32 0 38L0 0Z'), mix(red.base, red.deep, 0.6));
    a.flat(needle('M-130 0C-84 -18 -40 -32 0 -38L0 0Z'), mix(blue.base, blue.light, 0.4));
    a.flat(needle('M-130 0C-84 18 -40 32 0 38L0 0Z'), blue.deep);
    a.ball(x, y, 22, 22, GOLD, { shade: 0.12 });
    a.line('M80 232C96 176 134 134 184 114', '#FFFFFF', 11, 0.7);
    a.line('M72 278L72 270', '#FFFFFF', 10, 0.55);
  }),

  object('pyramid', (a) => {
    const lit: Ramp = { light: '#FFF2C4', base: '#FBD486', deep: '#E9A94F', shade: '#B9752F' };
    const dark: Ramp = { light: '#EDB062', base: '#D98F42', deep: '#B96D31', shade: '#8E4D2B' };
    const { sand, bark, leaf } = RAMPS;
    const [top, left, front, right]: Point[] = [[226, 46], [30, 408], [300, 446], [480, 392]];
    const rows = 9;
    // The smooth old casing is still there on the top rows.
    const cased = 2;
    // Every row of stones stands a little further out than the one above.
    const step = 8;
    const side = (foot: Point, way: number) =>
      Array.from({ length: rows }, (_, i): Point[] => {
        const [x, y] = between(top, foot, i / rows);
        return [[x + way * step * (i ? (i < cased ? 0 : 1) : 0.6), y + (i ? 0 : 2)], between(top, foot, (i + 1) / rows)];
      }).flat();
    const [one, two] = [side(left, -1), side(right, 1)];
    const cut = (points: Point[], r: number) => points.map(([x, y]): [number, number, number] => [x, y, r]);
    const sun = facet([...cut(one, 4), ...cut([front, top], 3)]);
    const shadow = facet([...cut(two, 4), ...cut([front, top], 3)]);
    const face = (d: string, foot: Point, paint: Ramp, dim: boolean) => {
      a.clip(d, () => {
        a.flat(d, dim ? a.linear([[0, paint.light], [0.5, paint.base], [1, mix(paint.base, paint.deep, 0.6)]]) : a.linear([[0, paint.light], [0.55, paint.base], [1, mix(paint.base, paint.deep, 0.35)]], 70));
        const at = (row: number, share: number) => between(between(top, foot, row / rows), between(top, front, row / rows), share);
        const level: string[] = [];
        const upright: string[] = [];
        for (let i = 1; i < rows; i++) level.push(`M${at(i, -0.2).join(' ')}L${at(i, 1).join(' ')}`);
        for (let i = 2; i < rows; i++) {
          const count = dim ? Math.ceil(i * 0.62) : Math.ceil(i * 0.8);
          for (let k = 0; k < count; k++) {
            const share = (k + (i % 2 ? 0.3 : 0.75)) / count;
            if (share < 0.98) upright.push(`M${at(i, share).join(' ')}L${at(i + 1, share).join(' ')}`);
          }
        }
        a.line(put(level.join('') + upright.join(''), 1.5, 3), paint.light, 3, dim ? 0.35 : 0.8);
        a.line(level.join(''), paint.deep, 4.5, dim ? 0.9 : 0.75);
        a.line(upright.join(''), paint.deep, 3.5, dim ? 0.8 : 0.6);
        const cap = `${line([[top[0], top[1] - 20], at(cased, dim ? 1 : -0.4), at(cased, dim ? -0.4 : 1)])}Z`;
        a.flat(put(cap, 0, 8), paint.shade, 0.45);
        a.flat(cap, a.linear(dim ? [[0, '#F6C27C'], [1, '#E9AC5E']] : [[0, '#FFFBE6'], [1, '#FFE9B0']]));
      });
    };
    face(shadow, right, dark, true);
    face(sun, left, lit, false);
    a.line(line([between(top, front, 0.02), front]), '#FFF8E2', 5, 0.75);
    mass(a, 'M22 424C40 394 84 392 130 402C190 416 240 436 300 424C360 412 420 376 470 394C492 404 498 426 492 444C486 464 470 470 440 470L66 470C36 470 12 452 22 424Z', sand, 10, () => {
      a.line('M60 436C120 424 170 440 220 450M330 446C370 432 410 420 456 424', sand.deep, 6, 0.6);
    });
    // A palm gives the size away.
    a.tube('M404 448C398 410 402 366 418 326', 19, bark);
    for (const [turn, length] of [[266, 64], [306, 72], [228, 72], [196, 74], [342, 74], [16, 60], [164, 60]] as const) mass(a, put('M0 -7C24 -30 72 -26 100 14C70 8 34 14 0 9Z', 418, 324, turn, length / 100, turn > 90 && turn < 270 ? -1 : 1), leaf, 5);
  }),

  object('eiffel-tower', (a) => {
    const iron: Ramp = { light: '#FFE0AE', base: '#E0A05F', deep: '#B4723F', shade: '#7E4A30' };
    const dim: Ramp = { light: '#BE7D4A', base: '#A5673C', deep: '#83502F', shade: '#5F3827' };
    const stone: Ramp = { light: '#FFFFFF', base: '#ECE6E4', deep: '#C6BBC2', shade: '#8F7F92' };
    const foot = 454;
    /** Half the width of the tower, and the width of one leg, at the height `y` of the picture. */
    const half = (y: number) => 3 + 167 * Math.exp((y - foot) / 158);
    const leg = (y: number) => 15 + 55 * Math.exp((y - foot) / 210);
    const inner = (y: number) => half(y) - leg(y);
    const steps = (from: number, to: number, count = 4) => Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);
    type Place = (x: number, y: number) => Point;
    const here: Place = (x, y) => [round(256 + x), round(y)];
    /** One storey: two legs that are joined by an arch. */
    const gate = (top: number, bottom: number, spring: number, crown: number, on: Place = here, detail = 4) => {
      const arch = (detail > 2 ? [0, 0.35, 0.66, 0.88, 0.98] : [0, 0.5, 0.88]).map((t): Point => [inner(spring + (crown - spring) * t) * Math.sqrt(1 - t * t), spring + (crown - spring) * t]);
      const edge = [...steps(bottom, spring, 2).slice(0, -1).map((y): Point => [inner(y), y]), ...arch];
      const join = (points: Point[]) => smoothLine(points.map(([x, y]) => on(x, y)));
      const opening = join([...edge.map(([x, y]): Point => [-x, y]), [0, crown], ...[...edge].reverse()]);
      const sides = [join(steps(top, bottom, detail).map((y): Point => [-half(y), y])), join(steps(bottom, top, detail).map((y): Point => [half(y), y]))];
      return { opening, d: `${sides[0]}${opening.replace('M', 'L')}${sides[1].replace('M', 'L')}Z` };
    };
    /** Crossed beams between two edges, storey by storey. */
    const cross = (one: (y: number) => number, two: (y: number) => number, levels: number[]) =>
      levels.slice(1).map((y, i) => `M${here(one(levels[i]), levels[i]).join(' ')}L${here(two(y), y).join(' ')}M${here(two(levels[i]), levels[i]).join(' ')}L${here(one(y), y).join(' ')}M${here(one(y), y).join(' ')}L${here(two(y), y).join(' ')}`).join('');
    const storey = (g: { opening: string; d: string }, levels: number[], px: number, rib: number) =>
      mass(a, g.d, iron, px, () => {
        a.line([-1, 1].map((side) => cross((y) => side * (inner(y) + rib * 0.7), (y) => side * (half(y) - 4), levels)).join(''), iron.deep, 4.5, 0.9);
        a.line(g.opening, iron.deep, rib * 2 + 5, 0.9);
        a.line(g.opening, '#FFD79A', rib * 2);
      });
    const floor = (y: number, w: number, h: number, holes: number) => {
      mass(a, plate(256 - w, y, w * 2, h, 7), iron, 6, () => {
        const gap = (w * 2) / holes;
        a.line(Array.from({ length: holes }, (_, i) => `M${round(256 - w + gap * (i + 0.5))} ${round(y + h * 0.45)}l0 ${round(h * 0.22)}`).join(''), iron.shade, 6, 0.75);
      });
      a.line(`M${256 - w + 7} ${y + 3}L${256 + w - 14} ${y + 3}`, '#FFF3DA', 4, 0.8);
    };

    // The two legs at the back are seen through the arches.
    const back = (k: number, y0: number, to: number): Place => (x, y) => [round(256 + x * k), round(y0 + (y - y0) * to)];
    for (const x of [-64, 64]) mass(a, plate(256 + x - 23, 412, 46, 20, 6), { ...stone, base: '#CFC6CC', deep: '#A99CAA' }, 5);
    mass(a, gate(350, foot, 424, 366, back(0.47, 350, 0.66), 2).d, dim, 7);
    mass(a, gate(260, 340, 322, 288, back(0.58, 260, 0.99), 2).d, dim, 6);

    for (const x of [-137, 137]) {
      mass(a, plate(256 + x - 46, 450, 92, 33, 9), stone, 8);
      a.line(`M${256 + x - 35} 455L${256 + x + 26} 455`, '#FFFFFF', 5, 0.9);
    }
    storey(gate(346, foot, 420, 372), [458, 430, 403, 377, 350], 9, 8);
    storey(gate(258, 336, 312, 284), [338, 316, 295, 275, 256], 7, 6);
    floor(330, 99, 27, 9);
    const spire = `${smoothLine(steps(100, 246).map((y) => here(-half(y) - 1, y)))}${smoothLine(steps(246, 100).map((y) => here(half(y) + 1, y))).replace('M', 'L')}Z`;
    mass(a, spire, iron, 8, () => a.line(cross((y) => -half(y) + 3, (y) => half(y) - 4, [250, 220, 193, 169, 147, 128, 111, 96]), iron.deep, 4.5, 0.9));
    floor(240, 60, 23, 5);
    floor(92, 30, 16, 0);
    mass(a, plate(241, 77, 30, 18, 5), iron, 4);
    mass(a, 'M236 79C236 58 276 58 276 79Z', iron, 5);
    a.tube('M256 62L256 28', 7.5, iron);
  }),

  object('cedar', (a) => {
    const green: Ramp = { light: '#7FD689', base: '#2F9E68', deep: '#1A7A5E', shade: '#0E4F4B' };
    const { bark } = RAMPS;
    /** One flat tier of a cedar: level below, low tufts above, thin at both ends. */
    const tier = (x0: number, x1: number, y: number, h: number, phase: number) => {
      const sizes = [1, 1.35, 0.85, 1.2, 0.95, 1.3, 0.8];
      const shares = Array.from({ length: Math.max(4, Math.round((x1 - x0) / 30)) }, (_, i) => sizes[(i + phase) % sizes.length]);
      const all = shares.reduce((sum, share) => sum + share, 0);
      const crest = (x: number) => round(y - 3 - h * 0.82 * Math.max(0, Math.min(1, (4.6 * (x - x0)) / (x1 - x0), (4.6 * (x1 - x)) / (x1 - x0))) ** 0.85);
      let [x, d] = [x0, `M${x0} ${y - 3}`];
      for (const share of shares) {
        const next = round(x + ((x1 - x0) * share) / all);
        const lift = (next - x) * 0.3;
        d += `C${round(x + 2)} ${round(crest(x) - lift)} ${round(next - 4)} ${round(crest(next) - lift)} ${next} ${crest(next)}`;
        x = next;
      }
      const w = (x1 - x0) / 3;
      return `${d}Q${x1 - 8} ${y + 5} ${round(x1 - w * 0.5)} ${y + 1}Q${round(x1 - w)} ${y + 8} ${round(x1 - w * 1.5)} ${y + 1}Q${round(x0 + w)} ${y + 8} ${round(x0 + w * 0.5)} ${y + 1}Q${x0 + 8} ${y + 5} ${x0} ${y - 3}Z`;
    };
    // Boughs on the far side, in the shade of the crown.
    for (const [x0, x1, y] of [[90, 420, 384], [110, 400, 328], [130, 380, 272], [160, 350, 218], [190, 322, 166]] as const) a.flat(tier(x0, x1, y, 32, 2), '#12604F');
    // The trunk is short and stout, and the boughs leave it almost level.
    a.tube('M250 446C236 412 190 402 120 398', 17, bark, { gloss: false });
    a.tube('M262 426C276 392 330 376 400 372', 17, bark, { gloss: false });
    mass(a, 'M160 472C196 460 218 438 222 398C226 330 234 210 246 104L266 104C278 210 286 330 290 398C294 438 316 460 352 472C362 480 354 488 340 488C318 488 306 480 292 482C276 484 270 492 256 492C242 492 236 484 220 482C206 480 194 488 172 488C158 488 150 480 160 472Z', bark, 12, () => {
      a.line('M238 404C238 436 228 454 208 470M262 394C262 432 266 454 276 472M276 406C278 432 292 452 312 468', bark.shade, 5, 0.45);
    });
    // Left and right take turns. Each tier has a dark underside, a green body and a sunny top.
    const tiers: [x0: number, x1: number, y: number, h: number, phase: number][] = [
      [18, 330, 394, 30, 0], [206, 494, 368, 30, 3],
      [46, 268, 340, 29, 4], [186, 466, 314, 30, 1],
      [70, 322, 286, 29, 2], [250, 444, 260, 28, 5],
      [104, 270, 232, 28, 1], [196, 412, 207, 28, 4],
      [138, 316, 178, 27, 3], [240, 378, 153, 26, 5],
      [170, 326, 124, 26, 2], [198, 306, 93, 24, 4],
    ];
    for (const [x0, x1, y, h, phase] of tiers) {
      const w = x1 - x0;
      const d = tier(x0, x1, y, h, phase);
      a.flat(put(d, 0, 9), green.shade);
      a.flat(d, a.linear([[0.1, green.base], [1, green.deep]]));
      a.flat(tier(round(x0 + w * 0.08), round(x0 + w * 0.8), y - h * 0.32, h * 0.6, phase + 1), a.linear([[0, '#A4E89A'], [1, '#48B871']]));
    }
  }),

  object('lighthouse', (a) => {
    const { red, snow, sky, blue } = RAMPS;
    const rock: Ramp = { light: '#D8DDF2', base: '#A3ACD2', deep: '#737DB0', shade: '#4C5590' };
    const lamp: Ramp = { light: '#FFFCE0', base: '#FFE27A', deep: '#FFB93E', shade: '#F08C1A' };
    // The sea around the rock, seen a little from above.
    const sea = blob([[26, 440], [70, 404], [150, 392], [256, 384], [366, 392], [444, 406], [486, 442], [452, 474], [372, 488], [300, 480], [226, 490], [140, 482], [62, 474]], 0.95);
    a.flat(put(sea, 0, 11), '#2F7FD6');
    a.flat(sea, a.linear([[0, '#A6DDFF'], [0.55, sky.base], [1, '#5DB4F6']]));
    a.line('M44 436C52 431 58 431 66 434M446 428C454 425 462 426 470 431M98 473C112 468 124 470 136 474M392 476C404 472 414 471 426 468', '#FFFFFF', 7, 0.8);
    const island = facet([[84, 446, 18], [100, 412, 20], [150, 398, 14], [182, 372, 18], [336, 372, 18], [366, 396, 14], [412, 410, 20], [430, 444, 18], [340, 464, 22], [252, 456, 16], [170, 466, 22]]);
    a.raw(`<path d="${put(island, 0, 4)}" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="15" stroke-linejoin="round" opacity=".85"/>`);
    mass(a, island, rock, 12, () => a.line('M146 398L168 430L152 470M368 392L344 428L362 470', rock.deep, 6, 0.6));
    const tower = wall(256, 416, 80, 168, 54, 0.15);
    upright(a, tower, snow, 18, () => {
      const band = (y0: number, y1: number) => `M150 ${y0}C190 ${y0 + 18} 322 ${y0 + 18} 362 ${y0}L362 ${y1}C322 ${y1 + 20} 190 ${y1 + 20} 150 ${y1}Z`;
      a.clip(band(202, 250) + band(300, 350), () => upright(a, tower, red, 18));
      a.flat('M150 160L362 160L362 198C322 212 190 212 150 198Z', glow(a, NIGHT.base, 0.35));
    });
    a.line('M207 214L198 344', '#FFFFFF', 10, 0.5);
    // A lit window, and a blue door with one step.
    mass(a, arch(256, 306, 38, 50), STEEL, 4);
    a.flat(arch(256, 302, 26, 39), a.linear([[0, '#E88A1E'], [0.35, '#FFC93F'], [1, '#FFE991']]));
    a.line('M256 302L256 264', STEEL.shade, 4, 0.8);
    mass(a, plate(218, 424, 76, 15, 6), STEEL, 4);
    mass(a, arch(256, 428, 62, 74), STEEL, 5);
    mass(a, arch(256, 428, 44, 63), blue, 6, () => a.line('M256 430L256 350', blue.deep, 4, 0.6));
    a.ball(267, 402, 4.5, 4.5, GOLD, { gloss: false });
    // Lamp room: glass, light and roof.
    upright(a, wall(256, 146, 42, 78, 42, 0.15), lamp, 9);
    a.dot(256, 110, 36, 36, glow(a, '#FFFFFF', 1));
    a.line('M219 80L219 146M293 80L293 146', NIGHT.base, 8);
    mass(a, 'M194 82C194 42 224 20 256 20C288 20 318 42 318 82C318 95 194 95 194 82Z', red, 10);
    a.shine(225, 50, 6, 16, 44, 0.7);
    a.ball(256, 19, 10.5, 10.5, GOLD, { gloss: false });
    // The gallery with its rail.
    mass(a, facet([[186, 150, 6], [326, 150, 6], [312, 178, 8], [200, 178, 8]]), NIGHT, 6);
    a.line([185, 220, 256, 292, 327].map((x) => `M${x} 146L${x} 120`).join(''), NIGHT.base, 6);
    a.tube('M178 117C210 123 302 123 334 117', 9, NIGHT, { gloss: false });
    mass(a, plate(172, 140, 168, 20, 10), NIGHT, 5);
  }),

  object('castle', (a) => {
    const stone: Ramp = { light: '#FFFFFF', base: '#E1E2F4', deep: '#B0B1DA', shade: '#7E7DB5' };
    const back: Ramp = { light: '#EDEDFA', base: '#CDCEEA', deep: '#A09FCF', shade: '#7E7DB5' };
    const roof: Ramp = { light: '#8FB6FF', base: '#2F6BEE', deep: '#1D45B8', shade: '#1E2F86' };
    const { coral, bark } = RAMPS;
    const bricks = (list: Point[]) => a.line(list.map(([x, y]) => `M${x} ${y}L${x + 18} ${y}`).join(''), stone.shade, 8, 0.28);
    const window = (x: number, y: number, w: number, h: number) => {
      mass(a, arch(x, y, w + 14, h + 9), back, 4);
      a.flat(arch(x, y - 3, w, h), a.linear([[0, '#E88A1E'], [0.35, '#FFC93F'], [1, '#FFE991']]));
      a.line(`M${x} ${y - 3}L${x} ${y - h}`, back.shade, 4, 0.8);
    };
    const spire = (x: number, y: number, r: number, h: number) => {
      const [tip, bow] = [y - h, r * 0.24];
      a.tube(`M${x} ${tip + 10}L${x} ${tip - 42}`, 7, GOLD, { gloss: false });
      mass(a, `M${x + 2} ${tip - 40}C${x + 18} ${tip - 48} ${x + 30} ${tip - 28} ${x + 54} ${tip - 34}C${x + 46} ${tip - 26} ${x + 46} ${tip - 20} ${x + 52} ${tip - 10}C${x + 32} ${tip - 4} ${x + 20} ${tip - 22} ${x + 2} ${tip - 12}Z`, coral, 5);
      const d = `M${x - r} ${y}C${x - r * 0.62} ${y - h * 0.3} ${x - r * 0.26} ${y - h * 0.68} ${x - 6} ${tip + 6}Q${x} ${tip - 5} ${x + 6} ${tip + 6}C${x + r * 0.26} ${y - h * 0.68} ${x + r * 0.62} ${y - h * 0.3} ${x + r} ${y}C${x + r} ${y + bow} ${x - r} ${y + bow} ${x - r} ${y}Z`;
      upright(a, d, roof, 13, () => {
        a.line(`M${x - r} ${y - 14}C${x - r * 0.6} ${y + 12} ${x + r * 0.6} ${y + 12} ${x + r} ${y - 14}`, roof.deep, 6, 0.5);
      });
      a.shine(x - r * 0.4, y - h * 0.3, 5, h * 0.15, 22, 0.55);
    };
    // The keep in the middle, further away.
    upright(a, wall(256, 330, 66, 168, 66, 0.12), back, 14, () => a.flat('M150 150L360 150L360 214L150 214Z', a.linear([[0.2, back.shade, 0.75], [1, back.shade, 0]])));
    window(256, 256, 30, 46);
    spire(256, 170, 88, 118);
    // The wall. Its walkway lies in shade, so that every gap between the teeth looks the same.
    const top = 300;
    a.flat(`M140 ${top - 20}L372 ${top - 20}L372 ${top + 10}L140 ${top + 10}Z`, mix(back.deep, back.shade, 0.25));
    const teeth = [184, 232, 280, 328];
    mass(a, `M110 ${top}${teeth.map((x) => `L${x - 15} ${top}L${x - 15} ${top - 24}Q${x - 15} ${top - 30} ${x - 9} ${top - 30}L${x + 9} ${top - 30}Q${x + 15} ${top - 30} ${x + 15} ${top - 24}L${x + 15} ${top}`).join('')}L402 ${top}L402 466L110 466Z`, stone, 8, () => {
      a.line(`M90 ${top + 15}L420 ${top + 15}`, stone.shade, 6, 0.3);
      bricks([[174, 338], [320, 346], [164, 392], [334, 404], [170, 434]]);
    });
    a.line(teeth.map((x) => `M${x - 9} ${top - 26}L${x + 6} ${top - 26}`).join(''), '#FFFFFF', 5);
    // The gate.
    const cuts = [198, 220, 242, 270, 298, 320, 342].map((turn) => put('M52 0L90 0', 256, 392, turn)).join('');
    mass(a, arch(256, 472, 142, 154), back, 9, () => a.line(`${cuts}M180 412L206 412M306 412L334 412M180 440L206 440M306 440L334 440`, back.shade, 4, 0.55));
    a.flat(arch(256, 472, 106, 136), '#4A2A2C');
    mass(a, arch(256, 474, 94, 128), bark, 8, () => {
      a.line('M232 340L232 480M256 330L256 480M280 340L280 480', bark.shade, 4.5, 0.65);
      a.flat('M200 384L312 384L312 396L200 396ZM200 438L312 438L312 450L200 450Z', NIGHT.base);
      a.line([216, 244, 268, 296].map((x) => `M${x} 390l0 0M${x} 444l0 0`).join(''), NIGHT.light, 5, 0.9);
    });
    a.ring(272, 420, 9, 10, 5, GOLD);
    // Two round towers.
    for (const x of [100, 412]) {
      upright(a, wall(x, 462, 62, 226, 57, 0.15), stone, 14, () => {
        a.flat(`M${x - 80} 210L${x + 80} 210L${x + 80} 286L${x - 80} 286Z`, a.linear([[0.2, stone.shade, 0.75], [1, stone.shade, 0]]));
        bricks([[x - 44, 372], [x + 14, 398], [x - 26, 432], [x + 24, 344]]);
      });
      window(x, 336, 26, 44);
      spire(x, 226, 80, 120);
    }
  }),

  object('tent', (a) => {
    const { orange, yellow, wood, turquoise } = RAMPS;
    const [A, L, R, B, S]: Point[] = [[190, 84], [28, 434], [322, 460], [380, 124], [488, 394]];
    const p = (point: Point) => point.join(' ');
    a.tube('M200 98L180 46M182 98L208 48', 12, wood, { gloss: false });
    const dim: Ramp = { light: '#FFB067', base: '#F0812B', deep: '#C95A1B', shade: '#9A3E16' };
    const side = `M${p(A)}C248 114 312 128 ${B[0] - 8} ${B[1]}Q${p(B)} ${B[0] + 5} ${B[1] + 10}C406 212 444 306 ${S[0] - 5} ${S[1] - 12}Q${p(S)} ${S[0] - 12} ${S[1] + 5}L${p(R)}C286 330 236 204 ${p(A)}Z`;
    mass(a, side, dim, 13, () => {
      a.line('M286 120C332 210 370 322 406 424', dim.shade, 5, 0.35);
      a.line('M291 120C337 210 375 322 411 424', '#FFFFFF', 3, 0.25);
      a.flat(`M${R[0] - 20} ${R[1] - 28}L${S[0] + 10} ${S[1] - 42}L${S[0] + 10} ${S[1] + 20}L${R[0] - 20} ${R[1] + 20}Z`, a.linear([[0, yellow.base], [1, yellow.deep]], 0));
    });
    // A look inside: the ground sheet and a sleeping bag, rolled up.
    const front = `M${p(A)}C156 212 98 330 ${L[0] + 4} ${L[1] - 12}Q${p(L)} ${L[0] + 12} ${L[1] + 1}L${R[0] - 12} ${R[1] - 1}Q${p(R)} ${R[0] - 4} ${R[1] - 12}C286 330 236 204 ${p(A)}Z`;
    a.clip(front, () => {
      a.flat(front, a.linear([[0.1, '#4A2140'], [0.75, '#82403B'], [1, '#9A5340']]));
      a.flat('M10 398L340 412L340 480L10 480Z', a.linear([[0, '#A05C3E'], [1, '#D79A5C']]));
      a.dot(196, 434, 54, 9, '#5A2B3F', 0.5);
      mass(a, plate(152, 384, 86, 50, 22), turquoise, 8);
      a.line('M202 382L202 436M222 382L222 436', yellow.base, 7);
      mass(a, oval(166, 409, 18, 25), { ...turquoise, base: '#5FE3CF', light: '#C9FFF4' }, 4);
      a.line('M172 410C172 400 158 400 158 410C158 422 176 424 177 409', turquoise.deep, 4.5, 0.85);
    });
    // The door is open: both flaps are tied back.
    const flap: Ramp = { ...orange, light: '#FFC58E', base: '#FF9640' };
    const left = `M${p(A)}C156 212 98 330 ${L[0] + 4} ${L[1] - 12}Q${p(L)} ${L[0] + 12} ${L[1] + 1}L122 443C140 398 142 352 122 312C152 256 178 176 ${p(A)}Z`;
    const right = `M${p(A)}C236 204 286 330 ${R[0] - 4} ${R[1] - 12}Q${p(R)} ${R[0] - 12} ${R[1] - 1}L262 454C236 408 232 364 250 328C228 262 204 176 ${p(A)}Z`;
    mass(a, left, flap, 10);
    mass(a, right, flap, 10);
    a.line(`M194 98C238 214 284 328 ${R[0] - 6} ${R[1] - 18}`, '#FFE3C4', 5, 0.75);
    a.clip(left, () => a.tube('M84 304C98 318 116 320 136 310', 15, yellow, { gloss: false }));
    a.clip(right, () => a.tube('M238 324C254 336 272 336 296 324', 15, yellow, { gloss: false }));
    // Pegs hold it to the ground.
    for (const [x, y] of [[29, 440], [322, 466], [484, 400]] as const) mass(a, put('M-8 -17L8 -17L5 14L0 22L-5 14Z', x, y, 14), wood, 4);
  }),

  object('passport', (a) => {
    const cover: Ramp = { light: '#7391F0', base: '#2F51C4', deep: '#1E3793', shade: '#142463' };
    const { cream } = RAMPS;
    const at = (d: string) => put(d, 256, 256, -8);
    // Back cover, pages, front cover: a booklet with a spine on its left.
    mass(a, at(plate(-134, -186, 296, 408, 26)), cover, 9);
    const pages = at(plate(-140, -192, 292, 402, 20));
    a.flat(pages, cream.shade);
    a.flat(put(pages, -2, -3), '#FFF6E4');
    a.line(at('M-120 202L132 202C144 202 148 198 148 186L148 -170M-120 196L128 196C138 196 142 192 142 182L142 -170'), cream.shade, 2.5, 0.8);
    mass(a, at(plate(-154, -208, 290, 398, 28)), cover, 13, () => {
      a.flat(at('M-170 -220L-126 -220L-126 200L-170 200Z'), cover.shade, 0.35);
      a.line(at('M-124 -220L-124 200'), cover.shade, 5, 0.55);
      a.line(at('M-119 -220L-119 200'), cover.light, 3, 0.55);
    });
    // The emblem is pressed into the cover in gold.
    const foil = a.linear([[0, '#FFF3C4'], [0.35, '#FFD257'], [0.6, '#F2A52C'], [1, '#FFE08A']], 50);
    const globe = at(oval(6, -32, 82, 82));
    const net = at('M-76 -32L88 -32M-62 -78Q6 -62 74 -78M-62 14Q6 -2 74 14M6 -114L6 50') + at(oval(6, -32, 40, 82));
    a.raw(`<path d="${put(globe + net, 2, 4)}" fill="none" stroke="${cover.shade}" stroke-width="9" opacity=".55"/>`);
    a.raw(`<path d="${globe + net}" fill="none" stroke="${foil}" stroke-width="9" stroke-linecap="round"/>`);
    for (const [x, y, w, h] of [[-54, -170, 120, 16], [-64, 86, 140, 18]] as const) a.flat(at(plate(x, y, w, h, h / 2)), foil);
    // The sign of the chip inside.
    a.raw(`<path d="${at(plate(-22, 124, 56, 36, 9))}" fill="none" stroke="${foil}" stroke-width="6"/>`);
    a.raw(`<path d="${at('M-22 142L-4 142M16 142L34 142')}${at(oval(6, 142, 9, 9))}" fill="none" stroke="${foil}" stroke-width="6"/>`);
    a.line(at('M-98 -186L-30 -186'), '#FFFFFF', 8, 0.55);
    a.line(at('M-12 -186L-8 -186'), '#FFFFFF', 8, 0.45);
  }),

  object('suitcase', (a) => {
    const { turquoise, yellow, coral } = RAMPS;
    // The pull-out handle rises behind the case.
    for (const x of [196, 336]) a.tube(`M${x} 170L${x} 66`, 15, STEEL);
    mass(a, plate(168, 32, 196, 42, 21), NIGHT, 7);
    a.shine(212, 45, 24, 4.5, 0, 0.45);
    for (const [x, y] of [[166, 456], [398, 450]] as const) a.ball(x, y, 20, 22, NIGHT, { gloss: false });
    // Shell: the front, and the side with the zip.
    const shell = plate(74, 164, 330, 282, 50);
    extrude(a, shell, [40, -15], { ...turquoise, base: '#19BBA9' }, { shade: 0.045, bevel: 6, inside: () => {
      const ribs = [136, 206, 276, 346].map((x) => `M${x} 200L${x} 410`).join('');
      a.line(put(ribs, 5, 0), turquoise.light, 6, 0.55);
      a.line(ribs, turquoise.deep, 11, 0.75);
    } });
    const zip = 'M146 157L374 156.5C402 156.5 424 178 424 206L424 389C424 412 412 428 394 437';
    a.line(put(zip, 2, 2), turquoise.shade, 5, 0.55);
    a.line(zip, turquoise.light, 3, 0.6);
    // Stickers from two journeys.
    const sun = (d: string) => put(d, 138, 236, -10);
    a.raw(`<path d="${sun(oval(0, 0, 41, 41))}" fill="${turquoise.shade}" opacity=".4" transform="translate(3 5)"/>`);
    a.flat(sun(oval(0, 0, 42, 42)), '#FFFBF0');
    a.flat(sun(oval(0, 0, 35, 35)), a.linear([[0, '#8FD3FF'], [1, '#3E8BFA']]));
    a.line(Array.from({ length: 8 }, (_, i) => put('M20 0L25 0', 138, 236, i * 45)).join(''), yellow.base, 6);
    a.flat(sun(oval(0, 0, 14, 14)), yellow.base);
    const heart = 'M0 30C-22 14 -36 0 -36 -16C-36 -28 -27 -36 -17 -36C-9 -36 -3 -32 0 -25C3 -32 9 -36 17 -36C27 -36 36 -28 36 -16C36 0 22 14 0 30Z';
    a.flat(put(heart, 315, 372, 12, 1.22), turquoise.shade, 0.35);
    a.flat(put(heart, 312, 366, 12, 1.22), '#FFFBF0');
    a.flat(put(heart, 312, 367, 12, 0.94), a.linear([[0, coral.light], [0.4, coral.base], [1, coral.deep]], 50));
    for (const x of [122, 356]) {
      mass(a, plate(x - 21, 438, 42, 18, 6), NIGHT, 4);
      a.ball(x, 464, 21, 22, NIGHT, { gloss: false });
      a.ball(x, 464, 8, 8, STEEL, { gloss: false });
    }
  }),
];
