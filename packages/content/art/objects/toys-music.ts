/**
 * Toys and musical instruments. One picture is one thing, so that they can also be counted.
 * The helpers at the top (a camera, sewing, round things) are shared with the things of the home and the clothes.
 */
import { object } from '../define.ts';
import { cast, form, limb, move, outline, oval, twin } from './animals-wild.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { bars, facet, mass } from './nature.ts';
import { thickness } from '../../../art/src/islands/diorama.ts';
import { INK, mix, RAMPS, type Art, type Paint, type Ramp } from '../../../art/src/kit.ts';

/* ---------- a camera ---------- */

/** Where a point in space lies in the picture: x runs to the right, y up and z towards us. */
export type Space = (x: number, y: number, z: number) => Point;

/** Looks at a thing that is turned by `turn` degrees, so that its right side shows, and down on it by `pitch` degrees. */
export function camera(cx: number, cy: number, turn: number, pitch: number, zoom = 1): Space {
  const [ct, st, cp, sp] = [Math.cos(rad(turn)), Math.sin(rad(turn)), Math.cos(rad(pitch)), Math.sin(rad(pitch))];
  return (x, y, z) => [round(cx + (x * ct - z * st) * zoom), round(cy + ((x * st + z * ct) * sp - y * cp) * zoom)];
}

/** The way on the screen from one point in space to another one. */
export function way(at: Space, x: number, y: number, z: number): Point {
  const [from, to] = [at(0, 0, 0), at(x, y, z)];
  return [round(to[0] - from[0]), round(to[1] - from[1])];
}

/** Lays a flat drawing somewhere in space: `place` says where each of its points goes. Works on absolute M, L, C, Q and Z commands. */
export const lay = (d: string, place: (u: number, v: number) => Point): string => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, u, v) => place(Number(u), Number(v)).join(' '));

/** A path straight through the points. */
export const poly = (...points: Point[]): string => `M${points.map((p) => p.join(' ')).join('L')}Z`;

/* ---------- shapes made of absolute pairs, so that `put` and `lay` can move them ---------- */

const list = (...values: number[]) => values.map(round).join(' ');

/** A bar with round corners. */
export function bar(x: number, y: number, w: number, h: number, r = Math.min(w, h) / 2): string {
  const c = Math.min(r, w / 2, h / 2);
  const k = c * 0.4477;
  const [right, low] = [x + w, y + h];
  return `M${list(x + c, y)}L${list(right - c, y)}C${list(right - k, y, right, y + k, right, y + c)}L${list(right, low - c)}C${list(right, low - k, right - k, low, right - c, low)}L${list(x + c, low)}C${list(x + k, low, x, low - k, x, low - c)}L${list(x, y + c)}C${list(x, y + k, x + k, y, x + c, y)}Z`;
}

/** The side of something round that stands upright, from its upper to its lower edge: a drum, a cup, a lampshade. */
export function wall(cx: number, top: number, bottom: number, rx: number, ry: number, rx2 = rx, ry2 = ry): string {
  const k = 0.5523;
  return `M${list(cx - rx, top)}C${list(cx - rx, top + ry * k, cx - rx * k, top + ry, cx, top + ry)}C${list(cx + rx * k, top + ry, cx + rx, top + ry * k, cx + rx, top)}L${list(cx + rx2, bottom)}C${list(cx + rx2, bottom + ry2 * k, cx + rx2 * k, bottom + ry2, cx, bottom + ry2)}C${list(cx - rx2 * k, bottom + ry2, cx - rx2, bottom + ry2 * k, cx - rx2, bottom)}Z`;
}

/** Part of an ellipse as an open line, in degrees. 0 is right, 90 is down. */
export function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number): string {
  const parts = Math.max(1, Math.ceil(Math.abs(to - from) / 80));
  const step = rad(to - from) / parts;
  const k = (4 / 3) * Math.tan(step / 4);
  let d = '';
  for (let i = 0; i <= parts; i++) {
    const t = rad(from) + step * i;
    const [x, y, dx, dy] = [cx + rx * Math.cos(t), cy + ry * Math.sin(t), -rx * Math.sin(t) * k, ry * Math.cos(t) * k];
    if (i) d += ` ${list(x - dx, y - dy)} ${list(x, y)}`;
    else d += `M${list(x, y)}`;
    if (i < parts) d += `C${list(x + dx, y + dy)}`;
  }
  return d;
}

/** Gives a flat thing its thickness; its face follows on top. A sliver of the side lies under the seam, so that nothing shines through there. */
export function thick(a: Art, d: string, [dx, dy]: Point, paint: Ramp) {
  thickness(a, d, [dx, dy], paint);
  const step = 1.2 / Math.hypot(dx, dy);
  a.flat(move(d, dx * step, dy * step), paint.deep);
}

/* ---------- sewing ---------- */

/** Stitches: short threads along a path. */
export function stitches(a: Art, d: string, color: string, width: number, dash = width * 2.2, gap = width * 2.4, opacity = 1) {
  a.raw(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-dasharray="${round(dash)} ${round(gap)}"${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`);
}

/** A bow of cloth around (x, y): two loops, two tails and the knot. */
export function bow(a: Art, x: number, y: number, size: number, angle: number, paint: Paint, px = 5, tails = true) {
  const at = (d: string) => put(d, x, y, angle, size / 100);
  if (tails) {
    mass(a, at('M-4 8C-16 30 -34 52 -56 68C-60 72 -56 78 -50 78L-22 82C-16 82 -14 78 -12 72C-6 52 2 30 10 10Z'), paint, px * 0.8);
    mass(a, at('M4 8C16 30 34 52 56 68C60 72 56 78 50 78L22 82C16 82 14 78 12 72C6 52 -2 30 -10 10Z'), paint, px * 0.8);
  }
  const r = typeof paint === 'string' ? RAMPS[paint] : paint;
  for (const side of [-1, 1]) {
    mass(a, at(`M0 0C${side * 26} -34 ${side * 66} -54 ${side * 88} -44C${side * 104} -34 ${side * 104} 34 ${side * 88} 44C${side * 66} 54 ${side * 26} 34 0 0Z`), paint, px, () => {
      a.line(at(`M${side * 18} -5C${side * 34} -14 ${side * 48} -18 ${side * 62} -18M${side * 18} 7C${side * 34} 14 ${side * 46} 18 ${side * 58} 19`), r.deep, size * 0.05, 0.75);
    });
  }
  mass(a, at('M-20 -14C-18 -26 18 -26 20 -14C24 -4 24 6 20 16C16 26 -16 26 -20 16C-24 6 -24 -4 -20 -14Z'), paint, px * 0.8);
}

export const GOLD: Ramp = { light: '#FFF0B0', base: '#FFC936', deep: '#EF9420', shade: '#C46A12' };
export const STEEL: Ramp = { light: '#FFFFFF', base: '#D5DEF5', deep: '#9CABDA', shade: '#56639A' };

export default [
  object('ball', (a) => {
    const { blue, snow, yellow } = RAMPS;
    const [cx, cy, r] = [256, 256, 220];
    const globe = oval(cx, cy, r, r);
    // The panels run from one cap to the other. This one is turned towards us and up to the right.
    const [px, py] = [0.27, -0.4];
    const pz = Math.sqrt(1 - px * px - py * py);
    const side = Math.hypot(px, pz);
    const [u, v] = [[pz / side, 0, -px / side], [(-px * py) / side, side, (-py * pz) / side]];
    /** A seam is half of a circle around the ball, from the cap to the rim. We see it as part of an ellipse. */
    const seam = (turn: number) => {
      const w = [0, 1, 2].map((i) => Math.cos(rad(turn)) * u[i] + Math.sin(rad(turn)) * v[i]);
      const end = Math.atan2(pz, -w[2]);
      const at = (t: number): Point => [cx + r * (Math.cos(t) * px + Math.sin(t) * w[0]), cy + r * (Math.cos(t) * py + Math.sin(t) * w[1])];
      const heading = (t: number): Point => [r * (-Math.sin(t) * px + Math.cos(t) * w[0]), r * (-Math.sin(t) * py + Math.cos(t) * w[1])];
      const parts = 3;
      const k = (4 / 3) * Math.tan(end / parts / 4);
      const go = (way: 1 | -1) => {
        const [first, step] = [way > 0 ? 0 : end, (way * end) / parts];
        let d = '';
        for (let i = 0; i < parts; i++) {
          const [t0, t1] = [first + step * i, first + step * (i + 1)];
          const [p, q, dp, dq] = [at(t0), at(t1), heading(t0), heading(t1)];
          d += `C${list(p[0] + dp[0] * k * way, p[1] + dp[1] * k * way)} ${list(q[0] - dq[0] * k * way, q[1] - dq[1] * k * way)} ${list(...q)}`;
        }
        return d;
      };
      const [x, y] = at(end);
      return { from: list(...at(0)), rim: list(x, y), there: go(1), back: go(-1), out: list(cx + (x - cx) * 1.4, cy + (y - cy) * 1.4) };
    };
    const panel = (from: number, to: number) => {
      const [one, middle, two] = [seam(from), seam((from + to) / 2), seam(to)];
      return `M${one.from}${one.there}L${one.out}L${middle.out}L${two.out}L${two.rim}${two.back}Z`;
    };
    const starts = [24, 146, 266];
    mass(a, globe, { ...snow, light: '#FBFCFF', base: '#EBF1FF', deep: '#B4C5F0' }, 20, () => a.flat(globe, a.radial([[0, '#A9BDF0', 0], [0.84, '#A9BDF0', 0], [1, '#A9BDF0', 0.75]])));
    a.clip(starts.map((start) => panel(start, start + 74)).join(''), () => mass(a, globe, { ...blue, light: '#86AEFF', base: '#2B6BF0' }, 20));
    a.clip(globe, () => {
      a.line(starts.flatMap((start) => [start, start + 74]).map((turn) => `M${seam(turn).from}${seam(turn).there}`).join(''), blue.shade, 4, 0.25);
    });
    // The cap lies flat on the ball, so we see it a little from the side.
    const cap = (reach: number, dx = 0, dy = 0) =>
      put(oval(0, 0, r * Math.sin(reach) * pz, r * Math.sin(reach)), cx + dx + r * px * Math.cos(reach), cy + dy + r * py * Math.cos(reach), (Math.atan2(py, px) * 180) / Math.PI);
    a.flat(cap(0.205, 2, 3), blue.shade, 0.35);
    mass(a, cap(0.2), { ...yellow, light: '#FFD95F', base: '#FCC22B', deep: '#F3A322' }, 4);
    a.shine(126, 158, 40, 21, -46, 0.8);
    a.shine(88, 224, 9, 17, 16, 0.6);
  }),

  object('teddy-bear', (a) => {
    const { coral, red } = RAMPS;
    const plush: Ramp = { light: '#F4CB97', base: '#D2935A', deep: '#AA683C', shade: '#7A4630' };
    const velvet: Ramp = { light: '#FFF8EA', base: '#FBE3BF', deep: '#E5BC8A', shade: '#BC8C60' };
    const thread = '#7A4630';
    const at = 'translate(256 156) rotate(-3)';
    const head = twin(0, [[0, -106], [78, -90], [130, -14], [112, 56], [56, 92], [0, 98]]);
    // Arms wide open for a hug, with soft palms.
    for (const side of [-1, 1]) {
      const x = (v: number) => 256 + side * v;
      form(a, limb([[x(56), 292, 40], [x(128), 318, 38], [x(172), 342, 44]]), plush, 10);
      const palm = oval(x(176), 346, 25, 27, side * -30);
      form(a, palm, velvet, 4);
      stitches(a, oval(x(176), 346, 19, 21, side * -30), velvet.shade, 3, 5, 6.5, 0.7);
    }
    for (const side of [-1, 1]) form(a, limb([[256 + side * 84, 408, 44], [256 + side * 112, 420, 54]]), plush, 10);
    const body = twin(256, [[256, 226], [318, 244], [356, 330], [350, 414], [306, 462], [256, 468]]);
    form(a, body, plush, 13, () => {
      cast(a, head, plush.shade, { at, dx: 6, dy: 24, opacity: 0.45 });
      for (const side of [-1, 1]) cast(a, oval(256 + side * 122, 428, 62, 68, side * 10), plush.shade, { dx: 6, dy: -6, opacity: 0.35 });
      a.line('M256 262C258 320 258 380 256 470', thread, 4, 0.6);
      a.line([300, 318, 336, 354, 372, 390, 408, 426].map((y) => `M250 ${y - 2}L263 ${y + 2}`).join(''), thread, 3.4, 0.6);
    });
    // A patch: this bear is loved.
    const patch = put(bar(-29, -27, 58, 54, 12), 310, 365, 9);
    a.flat(move(patch, 2, 4), plush.shade, 0.35);
    mass(a, patch, coral, 5, () => {
      for (const [x, y] of [[-14, -12], [12, -12], [-1, 1], [-14, 14], [12, 14]] as const) {
        const [dx, dy] = put(`${x} ${y}`, 310, 365, 9).split(' ').map(Number);
        a.dot(dx, dy, 4.5, 4.5, '#FFFFFF', 0.85);
      }
    });
    a.line(([[-16, -27, 0, -1], [0, -27, 0, -1], [16, -27, 0, -1], [-16, 27, 0, 1], [0, 27, 0, 1], [16, 27, 0, 1], [-29, -14, -1, 0], [-29, 0, -1, 0], [-29, 14, -1, 0], [29, -14, 1, 0], [29, 0, 1, 0], [29, 14, 1, 0]] as const)
      .map(([x, y, dx, dy]) => put(`M${x - dx * 6} ${y - dy * 6}L${x + dx * 3.5} ${y + dy * 3.5}`, 310, 365, 9)).join(''), '#FFF6E0', 3.6);
    // Legs stretch out towards us, so we look at the soles.
    for (const side of [-1, 1]) {
      const x = (v: number) => 256 + side * v;
      const foot = oval(x(122), 428, 62, 68, side * 10);
      form(a, foot, plush, 9);
      const sole = oval(x(123), 430, 43, 49, side * 10);
      form(a, sole, velvet, 6);
      stitches(a, oval(x(123), 430, 34, 40, side * 10), velvet.shade, 3.5, 7, 8, 0.7);
    }
    bow(a, 256, 272, 76, 0, red, 6);
    a.group(at, () => {
      for (const side of [-1, 1]) {
        form(a, oval(side * 92, -78, 44, 43), plush, 8, () => form(a, oval(side * 88, -68, 27, 26), velvet, 5));
      }
      form(a, head, plush, 13, () => {
        a.line('M0 -110C3 -70 3 -30 0 10', thread, 4, 0.55);
        a.line([-90, -73, -56, -39, -22].map((y) => `M-4 ${y - 2}L8 ${y + 2}`).join(''), thread, 3.4, 0.55);
      });
      form(a, oval(0, 44, 60, 46), velvet, 8);
      a.shine(-76, -52, 24, 11, -38, 0.6);
      // Buttons for eyes.
      for (const side of [-1, 1]) {
        a.dot(side * 58 + 2, 3, 21, 21, plush.shade, 0.5);
        a.dot(side * 58, 0, 21, 21, INK);
        a.dot(side * 58 - 1, -1.5, 18.5, 18, '#3A4890');
        a.dot(side * 58, 0, 13.5, 13.5, INK);
        for (const [dx, dy] of [[-4, 5], [5, 5], [5, -4]] as const) a.dot(side * 58 + dx, dy, 2.4, 2.4, '#8FA0E0');
        a.shine(side * 58 - 7, -8, 6, 5, -34, 0.95);
      }
      a.cheeks(0, 34, 178, 20, 0.35);
      form(a, outline([[-24, 14, 0.7], [0, 9], [24, 14, 0.7], [15, 32], [0, 39, 0.7], [-15, 32]]), { light: '#9A6A5C', base: '#6A3C33', deep: '#4C2829', shade: '#3A1E20' }, 4);
      a.line('M0 38L0 56M-30 52C-26 70 -6 72 0 56C6 72 26 70 30 52', '#6A3C33', 5.5);
      a.shine(-8, 17, 7, 3.4, -12, 0.75);
    });
  }),

  object('balloon', (a) => {
    const { red } = RAMPS;
    const skin: Ramp = { ...red, light: '#FFA79B', base: '#F24B4E' };
    a.tube('M256 408C282 430 236 446 252 470C258 480 268 484 266 496', 8, 'metal', { gloss: false });
    mass(a, 'M250 372L262 372C264 386 274 396 284 404C290 410 286 418 278 418L234 418C226 418 222 410 228 404C238 396 248 386 250 372Z', skin, 5);
    const body = 'M256 14C356 14 410 94 410 184C410 282 334 360 282 384C266 391 246 391 230 384C178 360 102 282 102 184C102 94 156 14 256 14Z';
    mass(a, body, skin, 17, () => {
      a.dot(236, 210, 130, 150, glow(a, '#FF8078', 0.75));
      // Light that shines through on the far side.
      a.flat(limb([[372, 238, 1], [350, 292, 7], [318, 330, 6], [284, 356, 1]]), '#FFA79B', 0.55);
    });
    a.flat('M238 384Q256 394 274 384L270 396Q256 402 242 396Z', red.deep, 0.9);
    a.shine(178, 104, 26, 50, 32, 0.85);
    a.shine(146, 182, 9, 17, 14, 0.65);
  }),

  object('kite', (a) => {
    const { leaf, lime, yellow, coral, wood } = RAMPS;
    const at = (d: string) => put(d, 300, 202, 28, 1.08);
    // The tail first: a cord with three bows.
    const tail = 'M202 376C172 408 104 396 94 436C86 480 172 494 226 460C272 430 320 422 366 454C384 466 402 472 424 468';
    a.line(tail, yellow.deep, 8);
    const [t, rr, b, l, c]: Point[] = [[0, -184], [146, -46], [0, 178], [-146, -46], [0, -46]];
    const quarter = (p: Point, q: Point, pull: number) => {
      const [mx, my] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      return `M${c.join(' ')}L${p.join(' ')}Q${round(mx + (c[0] - mx) * pull)} ${round(my + (c[1] - my) * pull)} ${q.join(' ')}Z`;
    };
    // The spars look out at the corners.
    for (const d of ['M0 -200L0 192', 'M-162 -46L162 -46']) a.tube(at(d), 14, wood);
    const pale: Ramp = { ...lime, light: '#F2FBB4', base: '#C4E45A', deep: '#8FC23F' };
    mass(a, at(quarter(l, t, 0.12)), leaf, 9);
    mass(a, at(quarter(t, rr, 0.12)), pale, 9);
    mass(a, at(quarter(b, l, 0.12)), pale, 9);
    mass(a, at(quarter(rr, b, 0.12)), { ...leaf, light: mix(leaf.light, leaf.base, 0.5) }, 9);
    a.line(at('M0 -184L0 178M-146 -46L146 -46'), leaf.shade, 5, 0.5);
    for (const [x, y, angle, paint] of [[104, 420, 64, coral], [228, 458, -30, yellow], [372, 458, 24, coral]] as const) bow(a, x, y, 44, angle, paint, 4, false);
    a.shine(290, 80, 34, 8, -14, 0.65);
  }),

  object('drum', (a) => {
    const { purple, yellow, coral, wood } = RAMPS;
    const [cx, rx, ry] = [256, 196, 60];
    const hoop: Ramp = { ...yellow, light: '#FFE9A8' };
    const body = wall(cx, 214, 404, 188, 57);
    mass(a, oval(cx, 380, rx + 4, ry), hoop, 6);
    mass(a, body, purple, 16, () => {
      a.flat(body, a.linear([[0, purple.shade, 0.35], [0.1, purple.shade, 0], [0.62, purple.shade, 0], [1, purple.shade, 0.55]], 0));
      a.dot(cx, 268, 220, 40, glow(a, purple.shade, 0.8));
    });
    // Ropes run up and down between the hoops.
    const on = (turn: number, y: number): string => list(cx + 189 * Math.sin(rad(turn)), y + 57 * Math.cos(rad(turn)));
    const rope = `M${[-90, -60, -30, 0, 30, 60, 90].map((turn, i) => on(turn, i % 2 ? 396 : 230)).join('L')}`;
    a.clip(body, () => {
      a.line(put(rope, 4, 6), purple.shade, 11, 0.5);
      a.line(rope, '#E3D5FF', 11);
      a.line(put(rope, -1.5, -2), '#FFFFFF', 6);
    });
    mass(a, wall(cx, 380, 408, rx + 4, ry), hoop, 10, () => a.line(arc(cx, 381, rx + 2, ry, 20, 160), hoop.light, 5, 0.8));
    mass(a, `${wall(cx, 204, 236, rx + 4, ry)}${oval(cx, 204, rx + 4, ry)}`, hoop, 10);
    mass(a, oval(cx, 204, rx + 4, ry), { ...hoop, base: '#FFD257' }, 4);
    a.line(arc(cx, 220, rx - 3, ry, 122, 152), '#FFFFFF', 8, 0.6);
    a.line(arc(cx, 220, rx - 3, ry, 160, 161), '#FFFFFF', 8, 0.6);
    const skin = oval(cx, 206, rx - 14, ry - 11);
    a.flat(skin, yellow.shade, 0.7);
    a.clip(skin, () => {
      mass(a, oval(cx, 210, rx - 14, ry - 11), { light: '#FFFFFF', base: '#FFF6E4', deep: '#F3DDBB', shade: '#D9AE7C' }, 5);
    });
    // Two sticks lie on the skin and lean on the far edge.
    const stick = (x0: number, y0: number, x1: number, y1: number) => {
      const angle = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
      const length = Math.hypot(x1 - x0, y1 - y0);
      a.clip(skin, () => a.line(`M${x0 + 8} ${y0 + 16}L${x1 + 8} ${y1 + 12}`, '#C98A4B', 18, 0.45));
      mass(a, put(facet([[0, -13, 12], [length, -8, 4], [length, 8, 4], [0, 13, 12]]), x0, y0, angle), wood, 6);
      a.ball(x1, y1, 22, 20, coral, { shade: 0.12 });
    };
    stick(416, 34, 214, 214);
    stick(96, 34, 298, 214);
  }),

  object('guitar', (a) => {
    const { cream } = RAMPS;
    const wood: Ramp = { light: '#FFD49A', base: '#FB9A3C', deep: '#E06E22', shade: '#A8441C' };
    const side: Ramp = { light: '#D9864A', base: '#A65A30', deep: '#7B3E29', shade: '#572B24' };
    const night: Ramp = { light: '#8A5A48', base: '#5B3329', deep: '#432322', shade: '#30181A' };
    const at = (d: string) => put(d, 117, 424, 40, 0.95);
    const body = twin(0, [[0, -252], [54, -246], [92, -204], [76, -150], [104, -108], [120, -56], [88, -2], [0, 14]]);
    const head = facet([[-31, -502, 12], [31, -502, 12], [38, -434, 14], [22, -406, 4], [-22, -406, 4], [-38, -434, 14]]);
    const neck = facet([[-26, -240, 2], [-22, -410, 2], [22, -410, 2], [26, -240, 2]]);
    // Tuning pegs, then the neck with its head, then the body.
    const pegs = [-484, -460, -436];
    for (const y of pegs) for (const k of [-1, 1]) {
      a.line(at(`M${k * 26} ${y}L${k * 48} ${y}`), '#8593C4', 7);
      mass(a, at(oval(k * 54, y, 11, 8.5)), night, 3);
    }
    thick(a, at(head), [7, 9], side);
    thick(a, at(neck), [7, 9], side);
    mass(a, at(head), wood, 7);
    thick(a, at(body), [11, 16], side);
    mass(a, at(body), wood, 10, () => {
      a.line(at(body), side.base, 17, 0.65);
      a.line(at(body), cream.base, 10);
      a.line(at('M-92 -84C-88 -40 -66 -14 -30 -4M-104 -60C-100 -40 -92 -24 -80 -12M66 -226C78 -206 74 -186 66 -168'), wood.deep, 4, 0.3);
    });
    // Rose and sound hole.
    a.dot(...spot(at, 0, -146), 52, 52, side.base, 0.55);
    a.dot(...spot(at, 0, -146), 48, 48, cream.base);
    a.dot(...spot(at, 0, -146), 42, 42, side.base);
    const hole = at(oval(0, -146, 38, 38));
    a.flat(hole, night.shade);
    a.clip(hole, () => a.flat(move(hole, 6, 8), '#6B3A2B'));
    // Bridge, fingerboard and nut.
    a.flat(move(at(bar(-48, -66, 96, 20, 8)), 3, 6), wood.shade, 0.5);
    mass(a, at(bar(-48, -66, 96, 20, 8)), night, 4);
    a.line(at('M-32 -60L32 -60'), cream.base, 4.5);
    a.flat(move(at(facet([[-26, -184, 3], [-22, -408, 2], [22, -408, 2], [26, -184, 3]])), 3, 5), wood.shade, 0.35);
    mass(a, at(facet([[-26, -184, 3], [-22, -408, 2], [22, -408, 2], [26, -184, 3]])), night, 5);
    a.line(at([-378, -350, -324, -300, -278, -257, -238, -220, -203].map((y) => `M-22 ${y}L22 ${y}`).join('')), '#E3EAFB', 3.4, 0.85);
    a.line(at('M-21 -408L21 -408'), cream.base, 7);
    // Six strings.
    const strings = Array.from({ length: 6 }, (_, i) => {
      const [low, high] = [-26 + i * 10.4, -16.5 + i * 6.6];
      const k = i < 3 ? -1 : 1;
      const peg = pegs[i < 3 ? 2 - i : i - 3];
      return `M${round(low)} -60L${round(high)} -408L${k * 17} ${peg}`;
    }).join('');
    a.line(put(at(strings), 2.5, 3.5), night.shade, 2.6, 0.35);
    a.line(at(strings), '#FFF9EA', 2.6);
    for (const y of pegs) for (const k of [-1, 1]) a.dot(...spot(at, k * 17, y), 4.6, 4.6, '#C9D4F2');
    a.shine(...spot(at, -66, -206), 7, 19, 62, 0.6);
    a.shine(...spot(at, -90, -60), 10, 30, 32, 0.55);
  }),

  object('trumpet', (a) => {
    const at = (d: string) => put(d, 250, 274, -28, 0.92);
    const pipe = 22;
    // The long loop behind the valves.
    bars(a, [[at(bar(-150, -2, 280, 92, 46)), pipe]], GOLD);
    // Mouthpiece and the pipe that leads to the bell.
    bars(a, [[at('M-188 -2L120 -2'), pipe]], GOLD);
    mass(a, at('M-262 -27C-268 -27 -270 -23 -270 -18L-270 14C-270 19 -268 23 -262 23C-255 23 -252 19 -246 14C-236 6 -226 5 -210 5L-196 5L-196 -9L-210 -9C-226 -9 -236 -10 -246 -18C-252 -23 -255 -27 -262 -27Z'), STEEL, 5);
    mass(a, at(facet([[-204, -15, 5], [-168, -16, 5], [-168, 12, 5], [-204, 11, 5]])), GOLD, 5);
    // Three valves with their buttons.
    for (const x of [-54, 0, 54]) {
      a.line(at(`M${x} -92L${x} -44`), GOLD.deep, 11);
      mass(a, at(bar(x - 17, -100, 34, 16, 7)), STEEL, 4);
      mass(a, at(bar(x - 21, -52, 42, 152, 8)), GOLD, 8);
      a.line(at(`M${x - 10} -26L${x - 10} 70`), '#FFFFFF', 6, 0.6);
      mass(a, at(bar(x - 24, -58, 48, 17, 7)), GOLD, 5);
      mass(a, at(bar(x - 24, 92, 48, 17, 7)), GOLD, 5);
    }
    // The bell opens like a flower.
    const bell = 'M84 -13C146 -15 190 -34 216 -70C228 -88 234 -104 238 -124L238 120C234 100 228 84 216 66C190 30 146 11 84 9Z';
    mass(a, at(bell), GOLD, 12);
    mass(a, at(bar(82, -18, 17, 32, 6)), GOLD, 4);
    mass(a, at(oval(240, -2, 34, 124)), GOLD, 5);
    const mouth = at(oval(241, -2, 26, 112));
    a.flat(mouth, a.linear([[0, GOLD.shade], [0.5, GOLD.deep], [1, GOLD.base]], 60));
    a.line(at('M112 -8C152 -11 182 -26 204 -54'), '#FFFFFF', 8, 0.75);
  }),

  object('piano', (a) => {
    const black: Ramp = { light: '#8B90B4', base: '#2B2D45', deep: '#1A1B30', shade: '#101122' };
    const top: Ramp = { ...black, light: '#A0A6CC', base: '#474B6A' };
    const ivory = ['#FFFFFF', '#A9B2D6'];
    const at = camera(300, 418, 42, 21, 1.1);
    const [rim, low, bed, key] = [180, 122, 162, 34];
    const curve = 'L-141 -124C-141 -154 -126 -172 -98 -172C-54 -172 -26 -148 -4 -104C18 -60 52 -58 94 -46C128 -36 141 -6 141 30';
    const lift = rad(50);
    const open = (u: number, v: number): Point => at(-141 + (u + 141) * Math.cos(lift), rim - 3 + (u + 141) * Math.sin(lift), v);
    const face = (...points: [x: number, y: number, z: number][]) => poly(...points.map((p) => at(...p)));
    // The lid stands open on its prop. The golden inside shines back from it.
    const lid = lay(`M-141 40${curve}L141 40Z`, open);
    thick(a, lid, [-7, -9], top);
    mass(a, lid, { ...black, base: '#3A3D5A' }, 7, () => a.dot(...open(-110, -50), 170, 76, glow(a, '#FFB38A', 0.3), 1, -32));
    a.tube(`M${at(116, rim - 6, -24).join(' ')}L${open(122, -24).join(' ')}`, 8, GOLD, { gloss: false });
    // Three legs with golden wheels.
    for (const [x, z] of [[8, -84], [-117, 112], [117, 112]]) {
      const [[x1, y1], [x2, y2]] = [at(x, low + 8, z), at(x, 10, z)];
      a.ball(x2, y2 + 6, 12, 11, GOLD, { shade: 0.12 });
      mass(a, facet([[x1 - 17, y1, 2], [x1 + 17, y1, 2], [x2 + 11, y2, 4], [x2 - 11, y2, 4]]), black, 8);
    }
    // The case. Its arms reach forward on both sides of the keys.
    const plan = lay(`M-141 140${curve}L141 140L119 140L119 44L-119 44L-119 140Z`, (u, v) => at(u, rim, v));
    thick(a, plan, way(at, 0, low - rim, 0), black);
    mass(a, plan, top, 4);
    const inner = lay('M-127 24L-127 -120C-127 -145 -116 -158 -96 -158C-61 -158 -37 -137 -16 -94C8 -46 48 -44 90 -33C116 -24 127 -4 127 24Z', (u, v) => at(u, rim, v));
    a.flat(inner, black.shade);
    a.clip(inner, () => {
      a.flat(move(inner, 0, 9), a.linear([[0, '#FFE08A'], [0.6, '#FBBF24'], [1, '#F08C1A']], 30));
      a.line(Array.from({ length: 12 }, (_, i) => `M${at(-116 + i * 21, rim - 6, 30).join(' ')}L${at(-116 + i * 21, rim - 6, -170).join(' ')}`).join(''), GOLD.shade, 2.6, 0.55);
    });
    // Seven white keys and five black ones between them. The right arm hides a little of them.
    a.clip(face([-119, 320, 44], [119, 320, 44], [119, rim, 44], [119, rim, 140], [119, 0, 140], [-180, 0, 140], [-180, 320, 140]), () => {
      a.flat(face([-119, bed - 14, 44], [119, bed - 14, 44], [119, low + 9, 140], [-119, low + 9, 140]), black.shade);
      for (let i = 0; i < 7; i++) {
        const [x0, x1] = [-119 + i * key + 1, -119 + (i + 1) * key - 1];
        a.flat(face([x0, bed, 133], [x1, bed, 133], [x1, bed - 17, 133], [x0, bed - 17, 133]), ivory[1]);
        a.flat(face([x0, bed, 44], [x1, bed, 44], [x1, bed, 133], [x0, bed, 133]), a.linear([[0, '#D3DAF2'], [0.3, ivory[0]], [1, '#FFFDF7']], 100));
      }
      for (const i of [1, 2, 4, 5, 6]) {
        const [x0, x1, up] = [-119 + i * key - 11, -119 + i * key + 11, bed + 12];
        a.flat(face([x1 + 6, bed, 50], [x1 + 6, bed, 100], [x1, bed, 100], [x1, bed, 50]), '#8593C4', 0.6);
        a.flat(face([x1, up, 44], [x1, up, 98], [x1, bed, 98], [x1, bed, 44]), black.shade);
        a.flat(face([x0, up, 98], [x1, up, 98], [x1, bed, 98], [x0, bed, 98]), black.base);
        a.flat(face([x0, up, 44], [x1, up, 44], [x1, up, 98], [x0, up, 98]), top.base);
      }
    });
    // The front below the keys.
    a.line(`M${at(-138, rim, 140).join(' ')}L${at(-121, rim, 140).join(' ')}M${at(121, rim, 140).join(' ')}L${at(141, rim, 140).join(' ')}L${at(141, low + 3, 140).join(' ')}`, black.deep, 3);
    mass(a, face([-141, rim, 140], [-119, rim, 140], [-119, bed - 15, 140], [119, bed - 15, 140], [119, rim, 140], [141, rim, 140], [141, low, 140], [-141, low, 140]), black, 6);
  }),
];

/** Where a point of the turned drawing lies on the canvas. */
function spot(at: (d: string) => string, x: number, y: number): Point {
  const [px, py] = at(`${x} ${y}`).split(' ').map(Number);
  return [px, py];
}

