/**
 * The Christmas pack: the tree, its decorations and sweets, and who brings the presents.
 * One picture is one thing (the bells are one pair), so that they can also be counted.
 * The snowman, the gingerbread person and the reindeer have the family face, everything else is a thing.
 */
import { object } from '../define.ts';
import { fluff } from './animals-farm.ts';
import { cast, coat, far, flip, limb, move, outline, oval, trace, twin, type Joint, type Point as Knot } from './animals-wild.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { bars, mass } from './nature.ts';
import { barrel, camera, chance, hoop, lay, line, OAK, poly, quad, stamp, upright } from './pack-farm.ts';
import { mix, RAMPS, roundRect, star, type Art, type Ramp } from '../../../art/src/kit.ts';

/* ---------- materials ---------- */

const GOLD: Ramp = { light: '#FFF3B8', base: '#FFC936', deep: '#EF9420', shade: '#A8580F' };
const RED: Ramp = { light: '#FF8F84', base: '#E93F45', deep: '#BF2549', shade: '#861A48' };
const FUR: Ramp = { light: '#FFFFFF', base: '#F4F7FF', deep: '#C2CFF2', shade: '#93A5DA' };
const PINE: Ramp = { light: '#8FDD84', base: '#2FA364', deep: '#1B7A5C', shade: '#0F5450' };
const HOLLY: Ramp = { light: '#8FE08C', base: '#37B06A', deep: '#1C855D', shade: '#0F5450' };

/* ---------- helpers ---------- */

/** White fur or wool along a closed line of points: one soft bump between every two of them. */
function woolly(points: Point[], puff = 0.56): string {
  return `M${points[0].map(round).join(' ')}${points.map(([x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length];
    const r = round(Math.hypot(nx - x, ny - y) * puff);
    return `A${r} ${r} 0 0 1 ${round(nx)} ${round(ny)}`;
  }).join('')}Z`;
}

/** Curls that make a white shape look like fur, like the wool of the sheep. */
const locks = (a: Art, list: Point[], s = 1) => a.line(list.map(([x, y]) => put('M-13 3C-13 -14 13 -14 13 3C13 13 -3 14 -3 4', x, y, 0, s)).join(''), FUR.deep, 5.5 * s, 0.85);

/** The ends of a bow: long ones hang down, flat ones lie on a lid. */
const TAILS = {
  long: 'M-4 4C10 30 26 56 52 84L58 104L74 92L94 90C72 60 40 24 16 -2Z',
  flat: 'M-8 6C18 22 46 40 80 60L79 45L102 38C70 20 40 2 14 -14Z',
};

/** A bow of ribbon around (x, y). We look into its two loops. With an empty text for `tails` it has no loose ends. */
function bow(a: Art, x: number, y: number, s: number, paint: Ramp, { turn = 0, tails = TAILS.long } = {}) {
  const at = (d: string) => put(d, x, y, turn, s);
  if (tails) for (const m of [(d: string) => at(d), (d: string) => at(flip(d))]) {
    mass(a, m(tails), paint, 5 * s, () => {
      a.line(m('M4 4C22 28 44 54 68 86'), paint.deep, 3.5 * s, tails === TAILS.flat ? 0 : 0.55);
      a.dot(x, y + 8 * s, 34 * s, 26 * s, glow(a, paint.shade, 0.75));
    });
  }
  for (const m of [(d: string) => at(d), (d: string) => at(flip(d))]) {
    mass(a, m('M0 -6C14 -46 66 -84 104 -74C134 -64 134 -4 108 14C80 30 26 22 0 10Z'), paint, 8 * s, () => {
      a.flat(m('M28 -8C46 -36 80 -56 98 -48C110 -40 106 -13 88 -5C68 3 46 2 28 -8Z'), mix(paint.deep, paint.shade, 0.6));
      a.flat(m('M28 -8C46 -36 80 -56 98 -48C80 -46 56 -30 40 -5Z'), paint.shade, 0.5);
      a.line(m('M12 7C32 14 60 16 84 11'), paint.deep, 4 * s, 0.55);
    });
  }
  mass(a, at('M-24 -18C-22 -30 22 -30 24 -18C28 -6 28 8 24 20C20 30 -20 30 -24 20C-28 8 -28 -6 -24 -18Z'), paint, 6 * s, () => a.line(at('M-10 -20C-14 -6 -14 8 -10 22M10 -20C14 -6 14 8 10 22'), paint.deep, 3.5 * s, 0.55));
  a.shine(x - 6 * s, y - 15 * s, 9 * s, 4 * s, -12, 0.7);
}

/** A sprig of holly: two leaves with thorns, and red berries. */
function holly(a: Art, x: number, y: number, s: number, turn = 0) {
  const leaf = 'M0 4Q-12 -1 -23 -11Q-14 -20 -28 -33Q-14 -40 -19 -56Q-8 -59 0 -78Q8 -59 19 -56Q14 -40 28 -33Q14 -20 23 -11Q12 -1 0 4Z';
  for (const side of [-62, 62]) {
    mass(a, put(leaf, x, y, turn + side, s), HOLLY, 5 * s, () => a.line(put('M0 -2L0 -64M0 -16L-12 -24M0 -16L12 -24M0 -38L-10 -45M0 -38L10 -45', x, y, turn + side, s), HOLLY.shade, 3 * s, 0.45));
  }
  for (const [dx, dy] of [[-12, 4], [12, 5], [1, -11]]) {
    const [bx, by] = put(`${dx} ${dy}`, x, y, turn, s).split(' ').map(Number);
    a.ball(bx, by, 11.5 * s, 11.5 * s, RED, { shade: 0.12 });
  }
}

export default [
  object('christmas-tree', (a) => {
    const cx = 256;
    // Trunk and pot.
    mass(a, `M${cx - 22} 376L${cx + 22} 376L${cx + 24} 450L${cx - 24} 450Z`, OAK, 8, () => a.flat(quad(cx - 40, 376, cx + 40, 436), a.linear([[0.5, OAK.shade, 0.9], [1, OAK.shade, 0]])));
    upright(a, barrel(cx, 446, 482, 62, 50, 0.2), RED, 13, 100, () => a.flat(barrel(cx, 440, 462, 80, 80, 0.2), RED.shade, 0.35));
    upright(a, barrel(cx, 434.6, 452, 74, 73, 0.2), GOLD, 10, 130);
    a.flat(oval(cx, 436, 74, 14.8), GOLD.light);
    a.flat(oval(cx, 437, 62, 11), OAK.shade);
    mass(a, `M${cx - 22} 420L${cx + 22} 420L${cx + 23} 438C${cx + 20} 444 ${cx - 20} 444 ${cx - 23} 438Z`, OAK, 8, () => a.flat(quad(cx - 40, 400, cx + 40, 440), OAK.shade, 0.45));

    /** One storey of branches. Its tips hang over the storey below. */
    type Tier = [top: number, low: number, half: number, tips: number];
    const sag = ([, , half]: Tier, x: number) => half * 0.2 * Math.sqrt(Math.max(0, 1 - ((x - cx) / half) ** 2));
    const branches = (tier: Tier): string => {
      const [top, low, half, tips] = tier;
      const points: Knot[] = [[cx, top, 0.4], [cx + half * 0.44, low - (low - top) * 0.36], [cx + half, low - 14, 0.4]];
      for (let i = 0; i < tips; i++) {
        const [x, next] = [cx + half - ((i + 0.62) * half * 2) / tips, cx + half - ((i + 1) * half * 2) / tips];
        points.push([x, low + sag(tier, x) + 6, 0.8]);
        if (i < tips - 1) points.push([next + half * 0.03, low + sag(tier, next) - 14, 0.2]);
      }
      points.push([cx - half, low - 14, 0.4], [cx - half * 0.44, low - (low - top) * 0.36]);
      return outline(points).replace(/-?\d+\.\d+/g, (v) => String(Math.round(Number(v))));
    };
    const tiers: Tier[] = [[214, 380, 204, 7], [150, 296, 166, 6], [92, 218, 128, 5], [50, 148, 86, 4]];
    const shapes = tiers.map(branches);
    const [ruby, golden] = [RED, GOLD].map((paint, i) => stamp(a, `ball${i}`, (part) => {
      part.flat(roundRect(-6, -25, 12, 10, 3), GOLD.deep);
      part.ball(0, 0, 17, 17, paint, { shade: 0.12 });
    }));
    const hang: [string, number, number][][] = [
      [[ruby(0, 0), 122, 372], [golden(0, 0), 206, 398], [ruby(0, 0), 304, 400], [golden(0, 0), 392, 368]],
      [[golden(0, 0), 158, 288], [ruby(0, 0), 256, 314], [golden(0, 0), 352, 290]],
      [[ruby(0, 0), 192, 214], [golden(0, 0), 304, 224]],
      [[ruby(0, 0), 262, 142]],
    ];
    shapes.forEach((shape, i) => {
      const [top, low, half] = tiers[i];
      mass(a, shape, PINE, 12, () => {
        // Needles that point down and outwards, then the shadow of the storey above.
        const needles = (count: number, seed: number) => Array.from({ length: count }, (_, k) => {
          const s = ((k + 0.5) / count) * 1.8 - 0.9;
          const t = 0.5 + chance(k + seed + i * 11) * 0.42;
          const p = (v: number) => `${Math.round(cx + half * s * v)} ${Math.round(top + (low - top) * v + half * 0.2 * v)}`;
          return `M${p(t)}L${p(t + 0.1)}`;
        }).join('');
        a.line(needles(9 - i, 2), PINE.light, 6, 0.4);
        a.line(needles(8 - i, 40), PINE.deep, 6, 0.8);
        if (shapes[i + 1]) for (const [dx, dy] of [[5, 18], [3, 9]]) a.flat(move(shapes[i + 1], dx, dy), PINE.shade, 0.32);
        // A chain of golden beads.
        const y = low - (low - top) * 0.2;
        const chain = `M${cx - half} ${round(y - 6)}Q${cx - half * 0.3} ${round(y + half * 0.24)} ${cx + half} ${round(y - half * 0.2)}`;
        for (const [color, width, shift] of [[PINE.shade, 11, 4], [GOLD.deep, 11, 0], [GOLD.light, 5, -1.5]] as const) {
          a.raw(`<path d="${move(chain, shift, shift)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-dasharray="0 14"${color === PINE.shade ? ' opacity=".45"' : ''}/>`);
        }
      });
      for (const [ball, x, y] of hang[i]) a.raw(ball.replace('translate(0 0)', `translate(${x} ${y})`));
    });
    const top = star(cx, 60, 46, 23, 5, -90, 0.25);
    mass(a, top, GOLD, 6);
    a.shine(241, 50, 10, 5, -36, 0.85);
  }),

  object('gift', (a) => {
    const paper: Ramp = { light: '#C6A8FF', base: '#8B5CF6', deep: '#6B3AD8', shade: '#44219A' };
    const side: Ramp = { light: '#7D4EE8', base: '#6A3ADB', deep: '#5529BC', shade: '#3A1B86' };
    const silk: Ramp = { light: '#FFF0A8', base: '#FFC93A', deep: '#EE9622', shade: '#A9590F' };
    const at = camera(252, 380, 32, 25, 1.24);
    const [w, d, h, lid] = [112, 104, 146, 44];
    /** A box from y0 to y1, `grow` wider than the present, with dots on its paper and ribbon around it. */
    const box = (grow: number, y0: number, y1: number, dots: Point[], shadow: number) => {
      const [bw, bd] = [w + grow, d + grow];
      const front = (u: number, v: number) => at(u, v, bd);
      const beside = (u: number, v: number) => at(bw, v, -u);
      a.flat(poly(at(-bw, y0, bd), at(bw, y0, bd), at(bw, y0, -bd), at(bw, y1, -bd), at(-bw, y1, -bd), at(-bw, y1, bd)), side.base);
      for (const [face, half, paint, ribbon, edge] of [[front, bw, paper, silk.base, silk.deep], [beside, bd, side, silk.deep, silk.shade]] as const) {
        mass(a, lay(quad(-half, y0, half, y1), face), paint, 0, () => {
          a.flat(dots.flatMap(([u, v]) => [oval(u, v, 8, 8), oval(-u, v, 8, 8)]).map((dot) => lay(dot, face)).join(''), mix(paint.base, paint.light, 0.62));
          if (shadow) a.flat(lay(quad(-half, y1 - shadow, half, y1), face), side.shade, 0.42);
          a.flat(lay(quad(-23, y0, 23, y1), face), ribbon);
          a.line(lay(`M-16 ${y0}L-16 ${y1}M16 ${y0}L16 ${y1}`, face), edge, 3, 0.6);
          if (shadow) a.flat(lay(quad(-23, y1 - shadow, 23, y1), face), silk.shade, 0.5);
        });
      }
      return [bw, bd];
    };
    box(0, 0, h, [[46, 28], [90, 28], [68, 62], [46, 96], [90, 96]], 20);
    const top = h + lid - 6;
    const [bw, bd] = box(11, h - 6, top, [[52, h + 16], [97, h + 16]], 0);
    const up = (u: number, v: number) => at(u, top, v);
    mass(a, lay(quad(-bw, -bd, bw, bd), up), { ...paper, light: '#E0D0FF', base: '#A683FB', deep: '#8B5CF6' }, 0, () => {
      a.flat([[52, 32], [97, 32], [52, 78], [97, 78]].flatMap(([u, v]) => [[u, v], [-u, v], [u, -v], [-u, -v]]).map(([u, v]) => lay(oval(u, v, 8, 8), up)).join(''), '#D3BDFF');
      // The shadow of the bow is purple on the paper and orange on the ribbon.
      const [sx, sy] = at(10, top, 8);
      a.dot(sx, sy, 118, 40, glow(a, side.shade, 0.75));
      const cross = poly(...([[-23, -bd], [23, -bd], [23, -23], [bw, -23], [bw, 23], [23, 23], [23, bd], [-23, bd], [-23, 23], [-bw, 23], [-bw, -23], [-23, -23]] as const).map(([u, v]) => up(u, v)));
      a.flat(cross, '#FFD75E');
      a.clip(cross, () => a.dot(sx, sy, 118, 40, glow(a, '#C96A10', 0.95)));
    });
    const [x, y] = at(0, top, 0);
    bow(a, x, y - 18, 1.2, silk, { tails: TAILS.flat });
  }),

  object('snowman', (a) => {
    const snow: Ramp = { light: '#FFFFFF', base: '#EAF0FF', deep: '#B4C5F0', shade: '#8FA3DC' };
    const felt: Ramp = { light: '#6D7DC0', base: '#33427F', deep: '#1E2A5A', shade: '#131B40' };
    const { orange } = RAMPS;
    bars(a, [['M150 352C108 338 78 306 58 258', 16], ['M84 312C64 312 46 306 32 294', 12], ['M70 284C78 264 80 250 78 234', 12], ['M362 352C404 338 434 306 454 258', 16], ['M428 312C448 312 466 306 480 294', 12], ['M442 284C434 264 432 250 434 234', 12]], OAK);
    mass(a, oval(256, 386, 134, 106), snow, 17, () => a.dot(262, 330, 132, 44, glow(a, snow.shade, 0.9)));
    for (const y of [366, 408, 450]) a.ball(256, y, 12.5, 12, felt);
    // The end of the scarf, with its fringe.
    const tail = 'M300 300C330 304 351 328 354 376L354 384Q354 391 347 392L312 395Q304 396 304 388C304 354 300 330 286 314Z';
    a.line('M311 388L311 412M322 388L323 412M334 388L335 411M345 386L347 409', RED.deep, 8);
    mass(a, tail, RED, 8, () => a.line('M290 354L360 348M290 378L360 372', '#FFFFFF', 8, 0.9));
    mass(a, oval(256, 284, 114, 56), RED, 11, () => a.line(hoop(256, 278, 118, 44, -84, 84), '#FFFFFF', 9, 0.92));
    a.clip(oval(256, 284, 114, 56), () => a.flat(oval(259, 220, 104, 94), RED.shade, 0.4));
    mass(a, oval(256, 210, 102, 93), snow, 15, () => a.cheeks(256, 238, 146, 20, 0.45));
    a.eyes(256, 196, 88, 14.5);
    a.smile(256, 254, 46);
    // A carrot for a nose.
    const carrot = (d: string) => put(d, 262, 224, -5);
    mass(a, carrot('M12 -20C26 -16 28 14 14 20C-2 24 -36 16 -66 7C-75 4 -75 -5 -66 -7C-36 -13 -4 -23 12 -20Z'), orange, 6, () => a.line(carrot('M-4 -22C0 -16 1 -11 0 -5M-28 16C-26 11 -26 6 -28 1M-42 -14C-40 -10 -39 -7 -40 -3'), orange.shade, 3.5, 0.5));
    // The hat, a little askew.
    const hat = (d: string) => put(d, 264, 124, -7);
    const brim = 'M-112 4C-112 -12 -64 -20 0 -20C64 -20 112 -12 112 4C112 22 64 30 0 30C-64 30 -112 22 -112 4Z';
    a.clip(oval(256, 212, 102, 93), () => a.flat(move(hat(brim), 3, 10), snow.shade, 0.6));
    mass(a, hat(brim), felt, 8);
    const crown = 'M-66 4L-74 -86C-74 -102 74 -102 74 -86L66 4C52 18 -52 18 -66 4Z';
    mass(a, hat(crown), felt, 11, () => a.line(hat('M-78 -14C-46 4 46 4 78 -14'), RED.base, 25));
    a.dot(...(hat('0 -87').split(' ').map(Number) as Point), 66, 9, felt.light, 0.4, -7);
    const [hx, hy] = hat('38 -8').split(' ').map(Number);
    holly(a, hx, hy, 0.62, 4);
  }),

  object('santa-hat', (a) => {
    // The point of the hat falls over to the right, gets thinner and thinner and ends in a bobble.
    const felt = outline([[62, 400, 0], [76, 306], [110, 208], [168, 122], [246, 76], [328, 86], [392, 138], [432, 212], [452, 292, 0], [414, 298, 0], [396, 240], [362, 194], [314, 174, 0.2], [346, 262], [372, 400, 0]]);
    mass(a, felt, RED, 18, () => {
      // Folds run out from the bend. They end where its shade begins.
      a.clip(move(felt, -18, -20.7), () => a.flat('M318 176C278 142 232 130 172 146C230 144 280 164 322 204ZM326 208C288 182 234 174 166 192C230 190 286 206 336 240ZM318 182C348 156 358 126 350 92C370 126 366 160 340 196Z', RED.deep, 0.6));
      a.line('M126 214C152 154 192 114 246 98', RED.light, 11, 0.6);
    });
    // Fur around the head, and the bobble.
    const curve = (x: number) => 1 - ((x - 222) / 190) ** 2;
    const xs = Array.from({ length: 8 }, (_, i) => 54 + i * 48);
    const band = woolly([[36, 404], ...xs.map((x): Point => [x, 364 + 24 * curve(x)]), [408, 404], ...[...xs].reverse().map((x): Point => [x, 428 + 36 * curve(x)])]);
    mass(a, band, FUR, 14, () => locks(a, [[88, 398], [140, 428], [184, 404], [238, 430], [284, 404], [330, 424], [370, 394]]));
    mass(a, fluff(436, 324, 52, 50, 9), FUR, 12, () => locks(a, [[418, 316], [450, 338]], 1));
  }),

  object('jingle-bell', (a) => {
    const r = 122;
    for (const [x, y, turn] of [[150, 354, 12], [362, 354, -12]] as const) {
      const at = (d: string) => put(d, x, y, turn);
      // The ribbon of the bow runs through the ring of each bell.
      const [rx, ry] = at(`0 ${-r - 15}`).split(' ').map(Number);
      const [dx, dy] = [(rx - 256) / 94, (ry - 162) / 94];
      a.ring(rx, ry, 28, 30, 11, GOLD);
      mass(a, limb([[256 + dx * 12, 162, 15], [256 + dx * 52, 162 + dy * 48, 14], [rx + dx * 19, ry + dy * 19, 11]]), RED, 5, () => a.line(line([[256 + dx * 14, 170], [rx + dx * 20, ry + dy * 20]]), RED.deep, 4, 0.55));
      a.clip(poly([rx - dy * 40, ry + dx * 40], [rx + dy * 40, ry - dx * 40], [rx + dy * 40 + dx * 60, ry - dx * 40 + dy * 60], [rx - dy * 40 + dx * 60, ry + dx * 40 + dy * 60]), () => a.ring(rx, ry, 28, 30, 11, GOLD));
      mass(a, at(oval(0, 0, r, r)), GOLD, 16, () => {
        // The seam where both halves meet, and the slit that lets the sound out.
        const band = (y0: number, y1: number) => `${hoop(0, y0, r + 4, 28)}${hoop(0, y1, r + 4, 28, 90, -90).replace('M', 'L')}Z`;
        a.flat(at(band(-14, 10)), GOLD.deep, 0.75);
        a.flat(at(band(-16, 3)), GOLD.base);
        a.flat(at(band(-15, -9)), GOLD.light, 0.9);
        const slit = `${oval(-54, 66, 16, 15)}${oval(54, 70, 16, 15)}M-54 60C-20 72 20 73 54 64L54 76C20 85 -20 84 -54 72Z`;
        a.flat(at(move(slit, 1.5, 4)), GOLD.light, 0.9);
        a.flat(at(slit), '#6E3412');
        if (x < 256) for (const reach of [8, 18]) a.dot(362 - reach, 358, r, r, '#DE7208', 0.36);
      });
      const [gx, gy] = at('-60 -62').split(' ').map(Number);
      a.shine(gx, gy, 27, 14, turn - 40, 0.9);
    }
    bow(a, 256, 146, 1.42, RED, { tails: '' });
  }),

  object('gingerbread', (a) => {
    const dough: Ramp = { light: '#F2BE82', base: '#CB8244', deep: '#A45E33', shade: '#6B3828' };
    const body = twin(256, [[256, 30], [332, 58], [360, 132], [324, 202, 0.5], [390, 199], [446, 196], [481, 239], [446, 284], [396, 292], [346, 300, 0.6], [354, 356], [390, 414], [400, 460], [354, 485], [306, 462], [280, 408], [256, 396]]);
    a.flat(move(body, 6, 9), dough.shade);
    a.flat(move(body, 3, 5), dough.shade);
    mass(a, body, dough, 14, () => {
      a.cheeks(256, 168, 140, 20, 0.55);
      a.line('M196 88l0 .1M322 96l0 .1M176 128l0 .1M150 244l0 .1M352 244l0 .1M214 330l0 .1M306 300l0 .1M180 408l0 .1M328 404l0 .1M218 282l0 .1M300 352l0 .1', dough.deep, 7, 0.55);
    });
    const icing = (d: string, width: number) => {
      a.line(move(d, 1.5, 4), dough.shade, width, 0.45);
      a.line(d, '#FFFFFF', width);
    };
    // Sugar icing on the hands, the feet and the forehead.
    const cuffs = 'M412 208L428 218L414 232L432 244L418 258L436 270L422 284M318 448L330 434L344 448L356 432L370 444L382 430';
    icing(cuffs + flip(cuffs, 256), 8.5);
    icing('M214 78C220 60 238 60 242 74C246 88 262 86 264 72C266 58 286 56 292 74', 9);
    a.eyes(256, 134, 88, 15.5);
    a.smile(256, 166, 54);
    for (const [y, paint] of [[284, RAMPS.leaf], [330, RAMPS.yellow]] as const) a.ball(256, y, 15, 15, paint, { shade: 0.1 });
    // A bow tie.
    const wing = 'M0 -9C16 -26 36 -32 46 -26C54 -18 54 18 46 26C36 32 16 26 0 9Z';
    for (const side of [wing, flip(wing)]) mass(a, put(side, 256, 230), RED, 6, () => a.line(put(side === wing ? 'M12 -2C22 -8 30 -10 38 -10' : 'M-12 -2C-22 -8 -30 -10 -38 -10', 256, 230), RED.deep, 4, 0.7));
    a.ball(256, 230, 13, 14, RED, { shade: 0.12 });
  }),

  object('candy-cane', (a) => {
    const white: Ramp = { light: '#FFFFFF', base: '#F5F2FF', deep: '#CDC5EC', shade: '#A99BD0' };
    const [L, R, half, turn, bent] = [264, 104, 44, 12, 3.3];
    const end = L + R * bent;
    /** The place at the length `s` of the cane, `o` to its outer side. */
    const on = (s: number, o: number): Point => {
      const f = Math.min(bent, Math.max(0, (s - L) / R));
      const more = s < L ? s - L : Math.max(0, s - end);
      return put(`${round(R - (R + o) * Math.cos(f) + Math.sin(f) * more)} ${round(-L - (R + o) * Math.sin(f) - Math.cos(f) * more)}`, 146, 438, turn).split(' ').map(Number) as Point;
    };
    const spine: Joint[] = [0, 0.5, 1].map((t): Joint => [...on(L * t, 0), half]);
    for (let i = 1; i <= 6; i++) spine.push([...on(L + ((end - L) * i) / 6, 0), half]);
    const cane = limb(spine);
    mass(a, cane, white, 14, () => {
      a.line(cane, '#DDD7F4', 5);
      // The stripes wind around the cane like the thread of a screw. Every edge is one soft curve.
      const edge = (s: number, way: number) => {
        const [from, to, middle] = [on(s + way * 34, way * half * 1.1), on(s - way * 34, way * half * -1.1), on(s + 8, 0)];
        return `${from.join(' ')}Q${middle.map((v, i) => round(2 * v - (from[i] + to[i]) / 2)).join(' ')} ${to.join(' ')}`;
      };
      const stripes: string[] = [];
      for (let s = -84; s < end + 90; s += 76) for (const [from, to] of [[0, 35], [51, 60]]) stripes.push(`M${edge(s + from, 1)}L${edge(s + to, -1)}Z`);
      coat(a, cane, stripes.join(''), RED, 14);
    });
    a.line(trace([on(12, 19), on(140, 19), on(L, 19), on(L + 60, 20), on(L + 124, 20)]), '#FFFFFF', 11, 0.7);
    a.line(trace([on(L + 150, 20), on(L + 162, 20)]), '#FFFFFF', 11, 0.7);
    const [x, y] = on(150, 0);
    mass(a, put('M-52 -11C-20 -2 20 -2 52 -11L52 11C20 20 -20 20 -52 11Z', x, y, turn), HOLLY, 6);
    bow(a, x, y + 4, 0.86, HOLLY, { turn: turn - 4 });
  }),

  object('ornament', (a) => {
    const [cx, cy, r] = [256, 310, 178];
    const [tilt, up] = [0.24, 0.97];
    /** A place on the ball: `lon` goes around, `lat` from the pole down. */
    const on = (lon: number, lat: number): Point => [cx + r * Math.cos(rad(lat)) * Math.sin(rad(lon)), cy - r * Math.sin(rad(lat)) * up + r * Math.cos(rad(lat)) * Math.cos(rad(lon)) * tilt];
    /** A line around the ball. It is as wide as the ball there, so it ends right at the edge. */
    const ring = (lat: number, back = false) => {
      const wide = r * Math.cos(rad(lat));
      return hoop(cx, cy - r * Math.sin(rad(lat)) * up, wide, wide * tilt, back ? 90 : -90, back ? -90 : 90);
    };
    /** Everything between two of these lines, and a bit more on both sides. */
    const belt = (north: number, south: number) => {
      const [y0, y1] = [north, south].map((lat) => round(cy - r * Math.sin(rad(lat)) * up));
      return `M40 ${y0}${ring(north).replace('M', 'L')}L472 ${y0}L472 ${y1}${ring(south, true).replace('M', 'L')}L40 ${y1}Z`;
    };
    /** A round dot on the ball gets narrow towards the sides. */
    const dots = (lat: number, lons: number[], size: number) => lons.map((lon) => oval(...on(lon, lat), size * Math.max(0.35, Math.cos(rad(lon))), size)).join('');
    // The cap. A ring goes through the hole in its top.
    upright(a, barrel(cx, 102.6, 134, 37, 44, 0.24), GOLD, 8, 74, () => a.line([-60, -36, -12, 12, 36, 60].map((t) => line([[cx + 37 * Math.sin(rad(t)), 102], [cx + 44 * Math.sin(rad(t)), 150]])).join(''), GOLD.shade, 3.5, 0.45));
    a.flat(oval(cx, 104, 37, 9), GOLD.light);
    a.flat(oval(cx, 104, 17, 4.2), GOLD.shade);
    a.clip(quad(200, 20, 312, 105), () => a.ring(cx, 73, 28, 32, 10.5, GOLD));
    const globe = oval(cx, cy, r, r);
    mass(a, globe, RED, 19, () => {
      coat(a, globe, belt(23, -21), FUR, 19);
      // A zigzag with a dot in every corner, between two golden lines.
      const [over, under] = [3.6, -3.6].map((thick) => Array.from({ length: 7 }, (_, i) => on(-90 + i * 30, (i % 2 ? 13 : -11) + thick)));
      a.flat(poly(...over, ...under.reverse()), RED.base);
      a.flat(dots(10, [-30, 30], 10.5) + dots(-7, [-60, 0, 60], 10.5), GOLD.deep);
      a.flat(belt(26, 21.6) + belt(-19.6, -24), GOLD.deep);
      a.flat(belt(26, 22.8) + belt(-19.6, -22.8), GOLD.base);
      a.flat(dots(37, [-72, -48, -24, 0, 24, 48, 72], 9) + dots(-38, [-60, -36, -12, 12, 36, 60], 9), '#FFFFFF');
    });
    a.shine(196, 180, 36, 16, -36, 0.85);
  }),

  object('reindeer', (a) => {
    const fur: Ramp = { light: '#E8BC92', base: '#B47C54', deep: '#87573F', shade: '#5B3A33' };
    const pale: Ramp = { light: '#FFFFFF', base: '#FFF2DC', deep: '#EACBA4', shade: '#C39A74' };
    const hoof: Ramp = { light: '#A79DC6', base: '#6F6796', deep: '#524A78', shade: '#37305A' };
    const horn: Ramp = { light: '#FFF0D2', base: '#EBC792', deep: '#C2935C', shade: '#8A5E3A' };
    const at = 'translate(334 246) rotate(3) scale(1.12)';
    const head = twin(0, [[0, -86], [52, -70], [72, -16], [58, 34], [50, 72], [0, 100]]);
    const body = 'M322 262C300 284 262 290 226 288C180 284 134 282 106 302C84 320 82 354 90 380C96 396 100 404 98 420L96 456C95 470 104 478 116 478L142 478C154 478 161 470 162 458L168 424C172 412 186 406 206 408C234 412 262 412 288 404L290 456C290 470 298 478 310 478L340 478C352 478 360 470 360 456L364 386C388 362 398 330 394 290Z';
    const dusk = mix(fur.deep, fur.base, 0.55);
    const shoe = (x: number, y: number, w: number, split = true) => {
      mass(a, `M${x} ${y}Q${x + w / 2} ${y - 9} ${x + w} ${y}L${x + w} 490L${x} 490Z`, hoof, 7);
      if (split) a.line(`M${x + w / 2 + 2} ${y + 14}L${x + w / 2 + 2} 480`, hoof.shade, 4, 0.8);
    };
    // A short white tail.
    mass(a, 'M124 292C112 272 94 260 66 256C58 274 60 296 74 310C88 322 108 324 122 314Z', pale, 7);
    for (const x of [170, 244]) mass(a, `M${x} 360L${x + 48} 360L${x + 48} 448Q${x + 48} 464 ${x + 34} 464L${x + 14} 464Q${x} 464 ${x} 448Z`, far(fur), 7, () => shoe(x, 438, 48, false));
    mass(a, body, fur, 14, () => {
      coat(a, body, 'M176 434C184 400 214 387 242 388C264 389 278 396 287 409L287 434Z', pale, 13);
      for (const [x, w] of [[92, 72], [286, 78]] as const) shoe(x, 450, w);
      // Soft folds where the legs begin.
      a.flat('M172 350C150 372 146 398 155 426C156 398 160 374 172 350ZM302 344C280 366 274 390 284 416C286 390 290 368 302 344Z', dusk);
      cast(a, head, fur.deep, { at, dx: 5, dy: 18, opacity: 0.6 });
    });
    // The white mane on the chest, and a collar with a bell.
    const mane = 'M290 300C264 340 268 394 296 420Q304 416 310 406Q318 430 339 447Q361 430 368 406Q374 416 383 420C410 394 412 344 380 300Z';
    a.clip(body, () => a.flat(move(mane, 5, 11), fur.shade, 0.35));
    mass(a, mane, pale, 8, () => {
      a.line('M310 406Q308 397 310 390M368 406Q370 397 368 390', pale.shade, 4, 0.6);
      a.line('M284 318C284 420 390 420 390 318', pale.shade, 20, 0.45);
    });
    a.tube('M283 312C281 412 390 413 379 305', 19, RED);
    a.ball(337, 402, 20, 20, GOLD);
    a.line('M324 406L350 406M337 406L337 415', GOLD.shade, 5);
    a.group(at, () => {
      const antler: [string, number][] = [['M26 -70C34 -96 62 -106 78 -132C90 -152 90 -170 80 -184', 20], ['M42 -96C34 -110 30 -122 32 -136', 15], ['M74 -124C90 -128 104 -138 112 -152', 15]];
      bars(a, [...antler, ...antler.map(([d, w]): [string, number] => [flip(d), w])], horn);
      const ear = 'M50 -46C78 -70 118 -66 134 -40C114 -14 80 -10 52 -18Z';
      const inner = 'M62 -39C84 -54 104 -52 118 -39C104 -26 80 -22 62 -26Z';
      for (const m of [(d: string) => d, (d: string) => flip(d)]) mass(a, m(ear), fur, 6, () => a.flat(m(inner), '#F9A8B8'));
      mass(a, head, fur, 11, () => {
        coat(a, head, oval(0, 78, 62, 46), pale, 11);
        a.cheeks(0, 20, 112, 18, 0.45);
      });
      a.eyes(0, -8, 94, 16);
      mass(a, 'M-26 42C-26 30 -14 26 0 26C14 26 26 30 26 42C26 54 12 62 0 62C-12 62 -26 54 -26 42Z', { light: '#8A6A78', base: '#4B2F44', deep: '#32203A', shade: '#1E2A5A' }, 4);
      a.shine(-9, 35, 7.5, 3.6, -14, 0.75);
      a.smile(0, 74, 34);
    });
  }),

  object('candle', (a) => {
    const wax: Ramp = { light: '#FFFFFF', base: '#FFF3DC', deep: '#EFCDA0', shade: '#C4905F' };
    const enamel: Ramp = { light: '#8FB3FF', base: '#2F6DF0', deep: '#1C4AC0', shade: '#1E2F86' };
    const cx = 236;
    // The dish with its handle.
    a.ring(430, 414, 50, 45, 19, enamel);
    mass(a, `M48 414C48 452 140 488 ${cx} 488C332 488 424 452 424 414C424 384 332 368 ${cx} 368C140 368 48 384 48 414Z`, enamel, 13);
    a.flat(oval(cx, 413, 188, 45), a.linear([[0, enamel.base], [1, enamel.light]], 60));
    const dish = oval(cx, 415, 172, 38);
    a.clip(dish, () => {
      a.flat(dish, a.linear([[0, enamel.shade], [0.6, enamel.deep], [1, enamel.base]]));
      a.dot(cx + 34, 430, 112, 26, glow(a, enamel.shade, 1));
    });
    upright(a, barrel(cx, 392, 424, 64, 76, 0.24), enamel, 11, 130);
    a.flat(oval(cx, 392, 64, 15.4), enamel.light);
    a.flat(oval(cx, 393, 56, 12), enamel.shade);
    // The candle: the flame shines through its top, and some wax ran down.
    const stick = barrel(cx, 208, 394, 51, 51, 0.22);
    upright(a, stick, wax, 13, 102, () => a.flat(quad(cx - 60, 196, cx + 60, 300), a.linear([[0, '#FFC46B', 0.95], [1, '#FFC46B', 0]])));
    const drips = `M${cx - 51} 206L${cx - 51} 262C${cx - 51} 276 ${cx - 33} 276 ${cx - 33} 262L${cx - 33} 246C${cx - 33} 236 ${cx - 19} 236 ${cx - 19} 246L${cx - 19} 300C${cx - 19} 315 ${cx + 1} 315 ${cx + 1} 300L${cx + 1} 252C${cx + 1} 242 ${cx + 13} 242 ${cx + 13} 252L${cx + 13} 270C${cx + 13} 283 ${cx + 30} 283 ${cx + 30} 270L${cx + 30} 240C${cx + 30} 232 ${cx + 38} 230 ${cx + 40} 238C${cx + 42} 250 ${cx + 51} 248 ${cx + 51} 238L${cx + 51} 206Z`;
    a.clip(stick, () => a.flat(move(drips, 3, 6), wax.deep, 0.8));
    mass(a, drips, { ...wax, base: '#FFFAEE', deep: '#F6DCB4' }, 6);
    mass(a, oval(cx, 208, 51, 12.5), { light: '#FFF3C9', base: '#FFE0A0', deep: '#F7C077', shade: '#D98D3C' }, 2.5);
    a.line(`M${cx} 209C${cx - 2} 200 ${cx} 192 ${cx + 2} 184`, '#4B2F44', 6.5);
    // The flame.
    const flame = (s: number, y: number) => put('M4 -86C20 -46 46 -24 46 18C46 50 24 68 0 68C-24 68 -46 50 -46 18C-46 -8 -34 -24 -24 -42C-16 -56 -6 -68 4 -86Z', cx, y, 0, s);
    mass(a, flame(1.08, 122), { light: '#FFC35C', base: '#FF8B2E', deep: '#EC5F22', shade: '#B53A1B' }, 9);
    a.flat(flame(0.74, 144), '#FFC93A');
    a.flat(flame(0.44, 162), '#FFF3BC');
    holly(a, 128, 428, 0.98, -6);
  }),

  object('sleigh', (a) => {
    const at = camera(244, 391, 24, 18, 1.12);
    const w = 60;
    const inner: Ramp = { light: '#DD3E4C', base: '#C42E47', deep: '#A12248', shade: '#6E1443' };
    const brass: Ramp = { light: '#F7CF74', base: '#DB9C2F', deep: '#B3711D', shade: '#7E4611' };
    /** A curve of the side view, at the depth z. */
    const along = (points: Knot[], z: number) => lay(trace(points), (u, v) => at(u, v, z));
    /** A bent wall from one side of the sleigh to the other. */
    const wall = (points: Knot[], half = w) => `${along(points, -half)}${along([...points].reverse(), half).replace('M', 'L')}Z`;
    const rail: Knot[] = [[-166, 244], [-138, 220], [-116, 172], [-72, 136], [-10, 122], [52, 130], [98, 164], [130, 208], [160, 222]];
    const prow: Knot[] = [[160, 222], [164, 180], [148, 128], [116, 80], [66, 54]];
    const side = (z: number) => lay(outline([...rail, ...prow.slice(1), [-96, 54], [-144, 80], [-168, 134], [-180, 194], [-184, 236]]), (u, v) => at(u, v, z));
    /** A golden curl that rolls in around (u, v): it starts right below its middle. */
    const curl = (u: number, v: number, size: number, tight: number, steps: number): Knot[] => Array.from({ length: steps }, (_, i) => {
      const [t, reach] = [rad(i * 45 - 90), size * tight ** (i / 2)];
      return [u + Math.cos(t) * reach, v + Math.sin(t) * reach];
    });
    const skid: Knot[] = [[-190, 27], [-170, 11], [-126, 6], [-30, 6], [70, 6], ...curl(154, 78, 72, 0.7, 10)];
    const runner = (z: number, paint: Ramp) => {
      for (const u of [-104, -8, 88]) a.tube(line([at(u, 62, z), at(u, 8, z)]), 13, paint, { gloss: false });
      a.tube(along(skid, z), 17, paint);
    };
    runner(-w + 6, brass);
    // Inside: the far side, a bench and its soft back.
    mass(a, side(-w), inner, 0, () => a.dot(...at(-10, 90, -w), 200, 70, glow(a, inner.shade, 0.9)));
    a.tube(along([...rail.slice(0, 6), [100, 152], [130, 197], [156, 218]], -w), 10, brass);
    mass(a, wall([[-162, 240], [-134, 214], [-112, 168], [-104, 100]]), inner, 0);
    const [plush, seat] = [w - 7, 134];
    mass(a, wall([[-146, 222], [-124, 194], [-104, 160], [-96, 120]], plush), HOLLY, 9, () => {
      for (const [u, v] of [[-126, 200], [-106, 166]]) for (const z of [-34, 0, 34]) a.dot(...at(u, v, z), 5, 5, GOLD.base);
    });
    a.flat(lay(quad(-plush, 96, plush, seat - 4), (u, v) => at(-22, v, -u)), HOLLY.deep);
    mass(a, lay(quad(-108, -plush, -20, plush), (u, v) => at(u, seat, v)), HOLLY, 4);
    a.tube(line([at(-20, seat - 5, -plush), at(-20, seat - 5, plush)]), 17, HOLLY);
    a.tube(line([at(-168, 243, -w - 4), at(-168, 243, w + 4)]), 25, GOLD);
    // The front bends up and forward.
    mass(a, wall(prow), inner, 0, () => a.flat(wall(prow), a.linear([[0, RED.light, 0.9], [0.4, RED.light, 0], [0.6, inner.shade, 0], [1, inner.shade, 0.9]])));
    a.tube(line([at(162, 225, -w - 4), at(162, 225, w + 4)]), 23, GOLD);
    // The near side with golden scrolls.
    mass(a, side(w), RED, 13, () => a.line(along(rail.map(([u, v]): Knot => [u + 3, v - 17]), w), RED.light, 5, 0.6));
    const scroll: Knot[] = [[-6, 74], [16, 66], ...curl(48, 97, 33, 0.72, 9)];
    for (const m of [1, -1]) a.tube(along(scroll.map(([u, v]): Knot => [-6 + (u + 6) * m, v]), w), 7.5, GOLD, { gloss: false });
    a.ball(...at(-6, 94, w), 11, 12, GOLD);
    a.tube(along(rail, w), 13, GOLD);
    a.line(along([...prow.slice(0, 4), [90, 62]], w), GOLD.deep, 5);
    for (const [u, v] of [[-168, 243], [162, 225]]) a.ball(...at(u, v, w + 4), 15, 15, GOLD);
    runner(w - 4, GOLD);
    for (const u of [-104, -8, 88]) a.ball(...at(u, 58, w - 4), 9, 9, GOLD, { gloss: false });
  }),

  object('stocking', (a) => {
    a.group('translate(-34 2)', () => {
      const sock = outline([[136, 124, 0], [334, 124, 0], [340, 206], [346, 272], [394, 314], [456, 346], [486, 402], [462, 460], [392, 482], [258, 482], [172, 462], [128, 402], [132, 300], [138, 200]]);
      const row = (x: number, y: number): Point => [x, y + 13 * (1 - ((x - 237) / 104) ** 2)];
      mass(a, sock, RED, 16, () => {
        // Knitted pattern: two zigzags and a row of snowflakes.
        const zigzag = (y: number, count: number) => line(Array.from({ length: count }, (_, i) => row(129 + i * 18, y + (i % 2 ? 16 : 0))));
        a.line(zigzag(178, 13) + zigzag(290, 16), '#FFFFFF', 8.5);
        a.line([172, 237, 302].map((x) => [0, 60, 120].map((t) => put('M0 -21L0 21', ...row(x, 243), t)).join('')).join(''), '#FFFFFF', 7.5);
        // Heel and toe in another wool.
        const [heel, toe] = [oval(164, 424, 84, 78, -24), oval(474, 414, 78, 100, 14)];
        a.line(heel + toe, '#FFFFFF', 13);
        for (const patch of [heel, toe]) coat(a, sock, patch, HOLLY, 16);
      });
      a.tube('M148 92C112 40 150 8 172 24C194 40 186 70 168 92', 15, HOLLY);
      const xs = Array.from({ length: 5 }, (_, i) => 130 + i * 52);
      const cuff = woolly([[106, 112], ...xs.map((x): Point => [x, 62]), [364, 108], ...[...xs].reverse().map((x): Point => [x, 142 + 13 * (1 - ((x - 237) / 104) ** 2)])]);
      mass(a, cuff, FUR, 13, () => locks(a, [[150, 104], [198, 122], [240, 98], [286, 120], [326, 98]]));
    });
  }),
];
