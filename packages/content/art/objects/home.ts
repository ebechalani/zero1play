/**
 * The house and the things in it. One picture is one thing, so that they can also be counted.
 */
import { object } from '../define.ts';
import { limb, move, oval, twin } from './animals-wild.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { bars, dusk, facet, mass } from './nature.ts';
import { arc, bar, camera, GOLD, lay, poly, STEEL, thick, wall, way, type Space } from './toys-music.ts';
import { INK, mix, RAMPS, type Art, type Ramp } from '../../../art/src/kit.ts';

const WHITE: Ramp = { light: '#FFFFFF', base: '#F6F9FF', deep: '#C9D5F3', shade: '#A9B7E2' };

type Span = [from: number, to: number];

/** A flat face with slightly soft corners. */
function slab(a: Art, d: string, color: string, soft = 3) {
  a.raw(`<path d="${d}" fill="${color}" stroke="${color}" stroke-width="${soft}" stroke-linejoin="round"/>`);
}

/** A small box in space: its top, front and right side. */
function box(a: Art, at: Space, [x0, x1]: Span, [y0, y1]: Span, [z0, z1]: Span, paint: Ramp, soft = 3) {
  slab(a, poly(at(x1, y0, z1), at(x1, y0, z0), at(x1, y1, z0), at(x1, y1, z1)), mix(paint.base, paint.deep, 0.75), soft);
  slab(a, poly(at(x0, y0, z1), at(x1, y0, z1), at(x1, y1, z1), at(x0, y1, z1)), mix(paint.base, paint.deep, 0.12), soft);
  slab(a, poly(at(x0, y1, z1), at(x1, y1, z1), at(x1, y1, z0), at(x0, y1, z0)), mix(paint.base, paint.light, 0.7), soft);
}

/** Window glass with a slanted reflection and the shade of its frame. */
function glass(a: Art, d: string, streaks: string) {
  a.clip(d, () => {
    a.flat(d, a.linear([[0, '#E8F8FF'], [0.5, '#B5E1FF'], [1, '#6DB9F5']], 55));
    a.flat(streaks, '#FFFFFF', 0.55);
    a.raw(`<path fill="#1D5CB0" fill-rule="evenodd" opacity=".35" transform="translate(4 5)" d="M-99 -99H700V700H-99Z${d}"/>`);
  });
}

export default [
  object('house', (a) => {
    const { blue } = RAMPS;
    const front: Ramp = { light: '#FFFDF6', base: '#FFF1D6', deep: '#F5D9AE', shade: '#C99A68' };
    const flank: Ramp = { light: '#F8DFB8', base: '#EFCB99', deep: '#DDAC78', shade: '#A8744A' };
    const tiles: Ramp = { light: '#FB7568', base: '#EA4542', deep: '#C02C47', shade: '#8E1F4C' };
    const at = camera(246, 422, 32, 16, 1.24);
    const [w, d, eave, peak] = [112, 92, 142, 256];
    const ahead = (u: number, v: number, out = 0) => at(u, v, d + out);
    const beside = (u: number, v: number, out = 0) => at(w + out, v, -u);
    // The roof is a thick slab that reaches over the walls.
    const slope = Math.atan2(peak - eave, w);
    const [reach, depth] = [30, 21];
    const [ex, ey] = [w + reach * Math.cos(slope), eave - reach * Math.sin(slope)];
    const [ox, oy, top] = [ex + depth * Math.sin(slope), ey + depth * Math.cos(slope), peak + depth / Math.cos(slope)];
    const [zf, zb] = [d + 24, -d - 20];
    slab(a, poly(at(-ex, ey, zf), at(0, peak, zf), at(0, peak, zb), at(-ex, ey, zb)), tiles.shade, 2);
    // The two walls that we see, on a low stone base. The line under their seam closes the gap between them.
    a.line(`M${at(w, 4, d).join(' ')}L${at(w, eave, d).join(' ')}`, flank.deep, 4);
    const side = lay(`M${-d} 0L${d} 0L${d} ${eave}L${-d} ${eave}Z`, beside);
    mass(a, side, flank, 7, () => {
      a.flat(lay(`M${-d} ${eave}L${d} ${eave}L${d} ${eave - 48}L${-d} ${eave - 48}Z`, beside), a.linear([[0, flank.shade, 0.8], [1, flank.shade, 0]], 90));
      a.flat(lay(`M${-d} 0L${d} 0L${d} 14L${-d} 14Z`, beside), '#A3AED4');
    });
    mass(a, lay(`M${-w} 0L${w} 0L${w} ${eave}L0 ${peak}L${-w} ${eave}Z`, ahead), front, 0, () => {
      a.line(lay(`M${-w - 20} ${eave - 24}L0 ${peak - 6}L${w + 20} ${eave - 24}`, ahead), front.shade, 26, 0.45);
      a.flat(lay(`M${-w} 0L${w} 0L${w} 14L${-w} 14Z`, ahead), '#C6CFE8');
    });
    // Door with a step.
    const arch = (x: number, half: number, height: number) =>
      `M${x - half} 0L${x - half} ${height - half}C${x - half} ${height - half * 0.44} ${x - half * 0.56} ${height} ${x} ${height}C${x + half * 0.56} ${height} ${x + half} ${height - half * 0.44} ${x + half} ${height - half}L${x + half} 0Z`;
    a.flat(move(lay(arch(-50, 41, 117), ahead), 2, 2), flank.deep);
    mass(a, lay(arch(-50, 40, 116), ahead), WHITE, 3);
    mass(a, lay(arch(-50, 30, 106), ahead), blue, 6, () => a.line(lay('M-50 2L-50 110', ahead), blue.shade, 3, 0.5));
    a.ball(...ahead(-31, 48), 6, 6, GOLD, { shade: 0.12, gloss: false });
    box(a, at, [-96, -4], [0, 9], [d, d + 30], STEEL);
    // Windows: one in front, two on the side, a round one under the roof.
    const window = (x: number, y: number, half: number, high: number, place: typeof ahead) => {
      const frame = lay(bar(x - half, y - high, half * 2, high * 2, 9), place);
      a.flat(move(frame, 3, 2), flank.shade, 0.7);
      mass(a, frame, WHITE, 3);
      const pane = (u: number, v: number) => bar(x + (u ? 3 : 8 - half), y + (v ? 3 : 8 - high), half - 11, high - 11, 4);
      const lean = `M${x - half} ${y - high * 0.6}L${x + half * 0.2} ${y + high}L${x + half * 0.8} ${y + high}L${x - half * 0.4} ${y - high * 0.6}Z`;
      glass(a, lay(pane(0, 0) + pane(1, 0) + pane(0, 1) + pane(1, 1), place), lay(lean, place));
    };
    window(48, 80, 37, 37, ahead);
    box(a, at, [6, 90], [34, 44], [d, d + 12], WHITE, 2);
    for (const z of [44, -44]) {
      window(z, 80, 29, 37, beside);
      box(a, at, [w, w + 12], [34, 44], [-z - 33, -z + 33], WHITE, 2);
    }
    const hole = (r: number) => lay(oval(0, 186, r, r), ahead);
    a.flat(move(hole(28), 2, 3), flank.deep);
    mass(a, hole(27), WHITE, 3);
    glass(a, hole(18), lay('M-20 174L4 210L16 210L-8 174Z', ahead));
    const on = (s: number, z: number): Point => at(ox * s, top + (oy - top) * s, z);
    a.flat(facet([[...at(ox, oy, zf), 0], [...at(ex, ey, zf), 0], [...at(ex, ey, zb), 6], [...at(ox, oy, zb), 1]]), tiles.shade);
    a.line(`M${on(0.03, zf).join(' ')}L${on(0.996, zf).join(' ')}L${on(0.996, zb + 6).join(' ')}`, tiles.deep, 4);
    mass(a, facet([[...on(0, zf), 0], [...on(1, zf), 0], [...on(1, zb), 3], [...on(0, zb), 12]]), { ...tiles, light: '#F05A52', base: '#DC3B40', deep: '#AB2640' }, 8, () => {
      const wide = (zf - zb) / 6;
      const rows = [0.2, 0.4, 0.6, 0.8].map((s, row) => {
        const z = (i: number) => zf + wide * ((row % 2) / 2 - i);
        return `M${on(s, z(0)).join(' ')}${[0, 1, 2, 3, 4, 5, 6].map((i) => `Q${on(s + 0.13, z(i + 0.5)).join(' ')} ${on(s, z(i + 1)).join(' ')}`).join('')}`;
      });
      a.line(rows.join(''), '#8E1F3C', 5, 0.4);
    });
    // Chimney.
    const [cx, cz, cw] = [62, -40, 14];
    const foot = (x: number) => top + ((oy - top) * x) / ox - 4;
    slab(a, poly(at(cx + cw, foot(cx + cw), cz + cw), at(cx + cw, foot(cx + cw), cz - cw), at(cx + cw, 292, cz - cw), at(cx + cw, 292, cz + cw)), flank.base, 1);
    slab(a, poly(at(cx - cw, foot(cx - cw), cz + cw), at(cx + cw, foot(cx + cw), cz + cw), at(cx + cw, 292, cz + cw), at(cx - cw, 292, cz + cw)), front.base, 1);
    box(a, at, [cx - cw - 6, cx + cw + 6], [286, 302], [cz - cw - 6, cz + cw + 6], { ...tiles, light: '#FF8A7A' });
    slab(a, poly(at(cx - 8, 302, cz + 8), at(cx + 8, 302, cz + 8), at(cx + 8, 302, cz - 8), at(cx - 8, 302, cz - 8)), tiles.shade);
    mass(a, facet([[...at(-ox, oy, zf), 9], [...at(0, top, zf), 5], [...at(ox, oy, zf), 1], [...at(ex, ey, zf), 4], [...at(0, peak, zf), 4], [...at(-ex, ey, zf), 7]]), tiles, 5);
    a.line(lay(`M${-ox * 0.88} ${top + (oy - top) * 0.88 - 7}L${-ox * 0.24} ${top + (oy - top) * 0.24 - 7}M${-ox * 0.13} ${top + (oy - top) * 0.13 - 7}L${-ox * 0.12} ${top + (oy - top) * 0.12 - 7}`, (u, v) => at(u, v, zf)), '#FFFFFF', 6, 0.55);
  }),

  object('bed', (a) => {
    const wood: Ramp = { light: '#FFE2B0', base: '#EDB56C', deep: '#C98546', shade: '#8E5A34' };
    const cloth: Ramp = { light: '#86AFFF', base: '#2F6DF0', deep: '#1C4AC0', shade: '#1E2F86' };
    const hem: Ramp = { light: '#FFFFFF', base: '#DCE8FF', deep: '#A6C0F7', shade: '#7F9EDB' };
    const at = camera(246, 352, 36, 30, 1.2);
    const [w, head, foot] = [104, -158, 158];
    const board = (high: number, bend: number, share = 1) => {
      const [x, top] = [(w + 8) * share, high * share];
      return `M${-x} ${-8 * share}L${-x} ${top - bend}C${-x} ${top - bend * 0.3} ${-x * 0.62} ${top} 0 ${top}C${x * 0.62} ${top} ${x} ${top - bend * 0.3} ${x} ${top - bend}L${x} ${-8 * share}Z`;
    };
    // Headboard with a panel.
    const back = lay(board(178, 60), (u, v) => at(u, v, head));
    thick(a, back, way(at, 0, 0, -20), wood);
    mass(a, back, wood, 7, () => {
      const panel = lay(board(178, 54, 0.84), (u, v) => at(u, v, head));
      a.flat(panel, wood.deep, 0.75);
      a.clip(panel, () => a.flat(move(panel, 3, 5), a.volume({ ...wood, light: '#FCD79C', base: '#E3A65E' })));
      a.dot(...at(6, 92, head), 128, 76, glow(a, wood.shade, 0.7), 1, 16);
    });
    // Rail, mattress and pillow.
    box(a, at, [-w, w + 4], [12, 42], [head, foot], wood);
    box(a, at, [-w + 4, w - 2], [42, 84], [head, foot], WHITE, 8);
    const pillow = lay('M-76 86C-56 76 56 76 76 86C88 100 88 132 76 146C54 156 -54 156 -76 146C-88 132 -88 100 -76 86Z', (u, v) => at(u, v + 2, -98 - (v - 84) * 0.72));
    a.dot(...at(4, 86, -88), 100, 26, glow(a, '#8FA3DA', 0.9), 1, 20);
    mass(a, pillow, { ...WHITE, base: '#F9FBFF', deep: '#C3D0F2' }, 11);
    // A quilt lies on the mattress and hangs down at the side. The sheet is folded back over it.
    const [near, far, lap] = [foot, -56, 98];
    /** Cloth over the mattress between two places along the bed. `low` is its lower edge at the side, from the pillow to the foot. */
    const drape = (z0: number, z1: number, top: number, out: number, low: string) =>
      `M${at(-w - 2, top - 8, z0).join(' ')}L${at(w - 12, top, z0).join(' ')}Q${at(w + out, top, z0).join(' ')} ${at(w + out, top - 18, z0).join(' ')}L${lay(low, (u, v) => at(w + out, v, u)).slice(1)}L${at(w + out, top - 18, z1).join(' ')}Q${at(w + out, top, z1).join(' ')} ${at(w - 12, top, z1).join(' ')}L${at(-w - 2, top - 8, z1).join(' ')}Z`;
    /** What hangs down lies in the shade, and the edge between is round. */
    const turn = (z0: number, z1: number, paint: Ramp) => {
      const side = (inset: number) => poly(at(w - inset, lap + 8, z0 - 9), at(w - inset, lap + 8, z1 + 9), at(w + 60, 0, z1 + 9), at(w + 60, 0, z0 - 9));
      a.flat(side(9), mix(paint.base, paint.deep, 0.45));
      a.flat(side(-4), mix(paint.base, paint.deep, 0.9));
    };
    const quilt = drape(far, near, lap, 8, `M${far} 34C${far + 20} 24 ${far + 40} 26 ${far + 58} 32C${far + 76} 38 ${far + 94} 26 ${far + 112} 28C${far + 134} 30 ${far + 146} 38 ${far + 164} 34C${far + 184} 28 ${near - 10} 30 ${near} 32`);
    a.flat(poly(at(-w - 2, lap - 8, near), at(-w + 6, lap - 2, near - 8), at(w, lap - 2, near - 8), at(w + 8, lap - 18, near), at(w + 8, 30, near), at(-w - 2, 30, near)), mix(cloth.base, cloth.deep, 0.4));
    mass(a, quilt, cloth, 0, () => {
      turn(far, near, cloth);
      const [across, along] = [[-6, 36, 78, 120], [-54, -4, 46]];
      const seams = across.map((z) => `M${at(-w - 2, lap, z).join(' ')}L${at(w - 12, lap, z).join(' ')}Q${at(w + 8, lap, z).join(' ')} ${at(w + 8, lap - 18, z).join(' ')}L${at(w + 8, 20, z).join(' ')}`).join('')
        + along.map((x) => `M${at(x, lap, far).join(' ')}L${at(x, lap, near).join(' ')}`).join('') + `M${at(w + 8, 62, far).join(' ')}L${at(w + 8, 62, near).join(' ')}`;
      for (const z of [15, 57, 99, 141]) for (const x of [-79, -29, 21, 70]) a.dot(...at(x - 5, lap, z - 6), 24, 13, glow(a, '#FFFFFF', 0.42), 1, -8);
      a.line(seams, cloth.shade, 4, 0.42);
      for (const z of across) for (const x of along) a.dot(...at(x, lap, z), 5.5, 4, '#CFE0FF');
      a.line(`M${at(-w, lap, far + 44).join(' ')}L${at(w - 12, lap, far + 44).join(' ')}Q${at(w + 10, lap, far + 44).join(' ')} ${at(w + 10, lap - 20, far + 44).join(' ')}L${at(w + 10, 30, far + 44).join(' ')}`, cloth.shade, 15, 0.4);
    });
    const sheet = drape(far - 8, far + 38, lap + 7, 12, `M${far - 8} 46C${far + 4} 40 ${far + 24} 44 ${far + 38} 48`);
    mass(a, sheet, hem, 0, () => {
      turn(far - 8, far + 38, hem);
      a.line(`M${at(-w, lap + 7, far + 26).join(' ')}L${at(w - 12, lap + 7, far + 26).join(' ')}Q${at(w + 12, lap + 7, far + 26).join(' ')} ${at(w + 12, lap - 11, far + 26).join(' ')}L${at(w + 12, 40, far + 26).join(' ')}`, '#6E9BF5', 5, 0.8);
    });
    // Footboard.
    const end = lay(board(84, 38), (u, v) => at(u, v, foot + 8));
    thick(a, end, way(at, 0, 0, -18), wood);
    mass(a, end, wood, 7, () => {
      const panel = lay(board(84, 32, 0.82), (u, v) => at(u, v + 2, foot + 8));
      a.flat(panel, wood.deep, 0.75);
      a.clip(panel, () => a.flat(move(panel, 3, 5), a.volume({ ...wood, light: '#FCD79C', base: '#E3A65E' })));
    });
  }),

  object('chair', (a) => {
    const wood: Ramp = { light: '#DDA26E', base: '#B4703F', deep: '#8A4E31', shade: '#623527' };
    const at = camera(250, 430, 30, 22, 1.14);
    const [w, seat, high] = [86, 150, 318];
    const pole = (from: [number, number, number], to: [number, number, number], r0: number, r1: number) => {
      const [[x0, y0], [x1, y1]] = [at(...from), at(...to)];
      mass(a, limb([[x0, y0, r0], [x1, y1, r1]]), wood, 7);
    };
    // The back leans away a little. Its two posts are the back legs.
    const lean = (y: number) => -72 - Math.max(0, y - seat) * 0.13;
    for (const x of [w - 10, -w + 10]) {
      pole([x, 8, -64], [x, seat, -72], 13, 17);
      pole([x, seat - 10, lean(seat)], [x, high - 10, lean(high)], 17, 15);
    }
    for (const x of [-37, 0, 37]) pole([x, seat - 6, -72], [x, high - 56, lean(high - 56)], 11, 11);
    // The top rail with a hole to carry the chair by.
    const plane = (u: number, v: number) => at(u, v, lean(v) + 15);
    const rail = lay(`M${-w - 6} ${high - 70}C-50 ${high - 78} 50 ${high - 78} ${w + 6} ${high - 70}C${w + 17} ${high - 66} ${w + 17} ${high - 10} ${w + 6} ${high - 2}C50 ${high + 20} -50 ${high + 20} ${-w - 6} ${high - 2}C${-w - 17} ${high - 10} ${-w - 17} ${high - 66} ${-w - 6} ${high - 70}Z`, plane)
      + lay(bar(-32, -12, 64, 24, 12), (u, v) => plane(-u, v + high - 30));
    thick(a, rail, way(at, 0, 0, -20), wood);
    mass(a, rail, wood, 8, () => a.line(lay(`M-84 ${high - 56}C-40 ${high - 64} 40 ${high - 64} 84 ${high - 56}`, plane), wood.deep, 4, 0.35));
    a.line(lay(`M-82 ${high - 10}C-60 ${high - 2} -40 ${high + 3} -16 ${high + 5}`, plane), '#FFFFFF', 7, 0.4);
    // Front legs, then the seat.
    for (const x of [-w + 12, w - 12]) pole([x, 6, 72], [x, seat - 10, 72], 13, 18);
    const top = lay(bar(-w - 9, -88, w * 2 + 18, 182, 36), (u, v) => at(u, seat + 14, v));
    thick(a, top, way(at, 0, -28, 0), wood);
    mass(a, top, { ...wood, light: '#EDBB8A', base: '#C5824F', deep: '#9E5F39' }, 6, () => {
      a.line(lay('M-70 -60C-20 -48 30 -66 78 -54M-78 -8C-30 4 40 -16 88 -4M-60 40C-20 52 40 34 84 46', (u, v) => at(u, seat + 14, v)), wood.deep, 4, 0.28);
    });
  }),

  object('lamp', (a) => {
    const { orange } = RAMPS;
    // A round belly on a flat foot.
    mass(a, `${wall(256, 450, 470, 98, 21)}${oval(256, 450, 98, 21)}`, orange, 8);
    mass(a, oval(256, 450, 98, 21), { ...orange, light: '#FFDDB8', base: '#FFAA5C' }, 4, () => a.dot(256, 450, 70, 15, orange.deep, 0.35));
    mass(a, bar(228, 428, 56, 26, 10), GOLD, 6);
    mass(a, bar(238, 236, 36, 70, 10), GOLD, 6);
    mass(a, oval(256, 366, 78, 76), orange, 12, () => a.dot(256, 290, 62, 34, glow(a, '#FFF3B8', 0.9)));
    a.shine(222, 336, 18, 10, -40, 0.8);
    a.shine(203, 366, 5, 9, 14, 0.6);
    // Chain to switch it on.
    a.line('M344 214L344 308', GOLD.deep, 5);
    a.ball(344, 318, 13, 13, GOLD, { shade: 0.12 });
    // The shade glows from inside.
    const shade = wall(256, 60, 224, 88, 17, 176, 35);
    a.flat(oval(256, 61, 87, 17), orange.deep);
    mass(a, shade, orange, 14, () => {
      a.dot(250, 216, 156, 136, a.radial([[0, '#FFF6C8', 1], [0.42, '#FFD873', 0.75], [1, '#FFB04A', 0]]));
      dusk(a, shade, 14, orange.shade, 0.2);
      const band: Ramp = { light: '#FFFFFF', base: '#FFF1CC', deep: '#F7C98A', shade: orange.deep };
      mass(a, wall(256, 207, 224, 167, 34, 176, 35), band, 4);
      mass(a, wall(256, 60, 72, 88, 17, 94.5, 18), band, 3);
    });
    a.flat(oval(256, 60, 88, 17), orange.deep);
    a.flat(oval(256, 62, 77, 13), '#FFF3B8');
    a.line('M154 104L128 168', '#FFFFFF', 11, 0.5);
  }),

  object('clock', (a) => {
    const { leaf, coral, cream } = RAMPS;
    const [cx, cy, r] = [256, 304, 172];
    // Feet, handle, hammer and the two bells.
    for (const side of [-1, 1]) a.tube(`M${cx + side * 92} ${cy + 118}L${cx + side * 126} ${cy + 168}`, 34, leaf);
    a.tube(`M${cx - 70} 98C${cx - 58} 18 ${cx + 58} 18 ${cx + 70} 98`, 18, STEEL);
    a.line(`M${cx} 140L${cx} 96`, STEEL.shade, 9);
    mass(a, bar(cx - 17, 78, 34, 26, 11), coral, 4);
    for (const side of [-1, 1]) {
      const at = (d: string) => put(d, cx + side * 118, 154, side * 38);
      const [bx, by] = at('0 -72').split(' ').map(Number);
      a.ball(bx, by, 13, 13, GOLD, { shade: 0.12, gloss: false });
      mass(a, at('M-66 0C-66 -40 -38 -64 0 -64C38 -64 66 -40 66 0C66 11 58 14 50 14L-50 14C-58 14 -66 11 -66 0Z'), GOLD, 9, () => a.line(at('M-70 -2L70 -2'), GOLD.deep, 5, 0.55));
      a.shine(cx + side * 118 + (side < 0 ? -36 : 2), side < 0 ? 122 : 106, 13, 7, side * 38 - 28, 0.85);
    }
    a.ball(cx, cy, r, r, leaf, { shade: 0.042, gloss: false });
    // The face lies deeper than the ring around it.
    const face = oval(cx, cy, r - 34, r - 34);
    a.dot(cx, cy, r - 30, r - 30, leaf.deep);
    a.clip(face, () => {
      a.flat(face, a.linear([[0, cream.base], [1, '#FFFFFF']], 50));
      a.raw(`<path fill="${cream.shade}" fill-rule="evenodd" opacity=".5" transform="translate(6 8)" d="M-99 -99H700V700H-99Z${face}"/>`);
    });
    for (let i = 0; i < 12; i++) {
      const big = i % 3 === 0;
      const t = rad(i * 30);
      const p = (reach: number) => `${round(cx + reach * Math.sin(t))} ${round(cy - reach * Math.cos(t))}`;
      a.line(`M${p(big ? 96 : 106)}L${p(119)}`, big ? INK : '#8593C4', big ? 13 : 9);
    }
    // Ten past ten.
    const hand = (turn: number, length: number, width: number) => {
      const t = rad(turn);
      const d = `M${cx} ${cy}L${round(cx + length * Math.sin(t))} ${round(cy - length * Math.cos(t))}`;
      a.line(put(d, 3, 5), cream.shade, width, 0.55);
      a.line(d, INK, width);
    };
    hand(305, 58, 15);
    hand(60, 88, 11);
    a.ball(cx, cy, 16, 16, coral, { shade: 0.12, gloss: false });
    a.line(arc(cx, cy, r - 16, r - 16, 196, 246), '#FFFFFF', 11, 0.65);
    a.line(arc(cx, cy, r - 16, r - 16, 184, 185), '#FFFFFF', 11, 0.55);
  }),

  object('cup', (a) => a.group('translate(-8 -22)', () => {
    const { pink } = RAMPS;
    const cocoa: Ramp = { light: '#C08A64', base: '#8C5638', deep: '#69392B', shade: '#472722' };
    // Handle first.
    a.tube('M352 208C444 184 474 244 460 302C446 356 392 374 340 366', 40, pink);
    const body = 'M46 138C46 192 380 192 380 138L366 372C360 440 318 472 213 472C108 472 66 440 60 372Z';
    mass(a, body, pink, 17, () => {
      a.dot(213, 178, 180, 34, glow(a, pink.deep, 0.55));
      for (const [y, r, turns] of [[214, 163, [-32, 8, 48]], [290, 157, [-14, 27, 64]], [366, 151, [-34, 8, 48]]] as const) {
        for (const turn of turns) {
          const [x, low, rx] = [213 + r * Math.sin(rad(turn)), y + 44 * Math.cos(rad(turn)), 23 * Math.cos(rad(turn)) + 1];
          a.dot(x + 2, low + 3, rx, 23, pink.deep, 0.35);
          a.dot(x, low, rx, 23, '#FFF6FA');
        }
      }
      dusk(a, body, 17, pink.deep, 0.3);
    });
    a.line('M82 214L90 330', '#FFFFFF', 13, 0.6);
    a.line('M92.5 362L93 366', '#FFFFFF', 13, 0.5);
    mass(a, oval(213, 138, 167, 45), { ...pink, light: '#FFE9F2', base: '#FFB6D4' }, 5);
    const inside = oval(213, 140, 148, 35);
    a.clip(inside, () => {
      a.flat(inside, a.linear([[0, pink.deep], [1, pink.base]], 0));
      mass(a, oval(213, 158, 142, 34), cocoa, 5, () => a.line(arc(213, 158, 134, 28, 200, 300), cocoa.light, 6, 0.6));
      a.dot(168, 148, 30, 7, '#FFFFFF', 0.35, -4);
    });
  })),

  object('key', (a) => {
    const at = (d: string) => put(d, 349, 152, 45, 1.13);
    // Ring, shaft and teeth are one piece. The hole runs the other way round.
    const hole = oval(0, 0, 46, 46).replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${-Number(x)} ${y}`);
    const shaft = 'M-19 80L19 80L19 252L78 252C82 252 86 256 86 260L86 284C86 288 82 292 78 292L58 292L58 304L70 304C74 304 78 308 78 312L78 338C78 342 74 346 70 346L19 346L19 352C19 364 10 372 0 372C-10 372 -19 364 -19 352Z';
    const d = at(oval(0, 0, 102, 102) + hole + shaft);
    thick(a, d, [9, 12], { ...GOLD, base: '#F2A71F', deep: '#D97B18' });
    mass(a, d, GOLD, 9, () => {
      a.line(at(oval(0, 0, 74, 74)), GOLD.deep, 9, 0.5);
      a.line(put(oval(0, 0, 74, 74), 350.5, 154, 45, 1.13), GOLD.light, 4, 0.7);
      a.line(at('M-6 128L-6 340'), '#FFFFFF', 8, 0.6);
    });
    // Two collars below the ring.
    for (const [y, half, high] of [[104, 36, 22], [134, 29, 15]] as const) {
      const collar = at(bar(-half, y - high / 2, half * 2, high, high * 0.45));
      thick(a, collar, [8, 10], { ...GOLD, base: '#F2A71F', deep: '#D97B18' });
      mass(a, collar, GOLD, 5);
    }
    a.line(arc(349, 152, 98, 98, 196, 252), '#FFFFFF', 11, 0.75);
    a.line(arc(349, 152, 98, 98, 182, 183), '#FFFFFF', 11, 0.6);
  }),

  object('umbrella', (a) => {
    const { purple, wood } = RAMPS;
    const at = (d: string) => put(d, 268, 246, 13, 0.93);
    const pale: Ramp = { light: '#E3D6FF', base: '#B18CFB', deep: '#8B5CF6', shade: purple.deep };
    // Handle and shaft.
    bars(a, [[at('M0 176L0 232C0 290 -80 290 -80 236'), 30]], wood);
    a.tube(at('M0 -20L0 176'), 14, STEEL);
    mass(a, at(bar(-18, 162, 36, 22, 8)), GOLD, 5);
    // The inside, then five panels between the ribs.
    a.flat(at(oval(0, -8, 230, 32)), purple.shade);
    const tips: Point[] = [[-232, -8], [-146, 14], [-50, 24], [50, 24], [146, 14], [232, -8]];
    const top = -206;
    const rib = ([x, y]: Point) => ({ down: `C${round(x * 0.56)} ${top + 2} ${round(x * 0.98)} ${round(top * 0.52)} ${x} ${y}`, up: `C${round(x * 0.98)} ${round(top * 0.52)} ${round(x * 0.56)} ${top + 2} 0 ${top}` });
    const panel = (i: number) => {
      const [p, q] = [tips[i], tips[i + 1]];
      return `M0 ${top}${rib(p).down}Q${round((p[0] + q[0]) / 2)} ${round((p[1] + q[1]) / 2 - 36)} ${q[0]} ${q[1]}${rib(q).up}Z`;
    };
    const canopy = at(`M0 ${top}${rib(tips[0]).down}${[1, 2, 3, 4, 5].map((i) => `Q${round((tips[i - 1][0] + tips[i][0]) / 2)} ${round((tips[i - 1][1] + tips[i][1]) / 2 - 36)} ${tips[i].join(' ')}`).join('')}${rib(tips[5]).up}Z`);
    a.flat(canopy, purple.deep);
    for (const i of [0, 1, 2, 3, 4]) mass(a, at(panel(i)), i % 2 ? pale : purple, 7);
    a.flat(canopy, a.radial([[0, purple.shade, 0], [0.6, purple.shade, 0], [1, purple.shade, 0.5]], 0.3, 0.3, 0.85));
    // Tip, and small caps at the ends of the ribs.
    mass(a, at(bar(-8, -244, 16, 44, 8)), STEEL, 4);
    mass(a, at('M-24 -200C-20 -214 20 -214 24 -200C16 -192 -16 -192 -24 -200Z'), purple, 4);
    for (const [x, y] of tips) {
      const [tx, ty] = at(`${x} ${y}`).split(' ').map(Number);
      a.ball(tx, ty, 7, 7, GOLD, { shade: 0.12, gloss: false });
    }
    a.shine(...spot(at, -118, -128), 13, 36, 58, 0.55);
    a.shine(...spot(at, -170, -72), 6, 12, 34, 0.45);
  }),

  object('spoon', (a) => {
    const silver: Ramp = { light: '#FFFFFF', base: '#CDD2DF', deep: '#959DB5', shade: '#646C88' };
    const at = (d: string) => put(d, 172, 338, 45, 1.13);
    const body = at('M0 -342C20 -342 35 -328 35 -305C35 -262 13 -190 13 -130C13 -104 20 -90 36 -76C66 -50 85 -10 84 32C82 84 46 119 0 119C-46 119 -82 84 -84 32C-85 -10 -66 -50 -36 -76C-20 -90 -13 -104 -13 -130C-13 -190 -35 -262 -35 -305C-35 -328 -20 -342 0 -342Z');
    a.flat(move(body, 4, 6), a.linear([[0, silver.deep], [0.5, silver.shade]], 20));
    a.flat(move(body, 2, 3), a.linear([[0, silver.deep], [0.5, silver.shade]], 20));
    mass(a, body, silver, 7, () => {
      a.line(at(oval(0, -297, 15, 25)), silver.deep, 4, 0.7);
      a.line(at('M-9 -252C-8 -214 -3 -170 -2 -118'), '#FFFFFF', 8, 0.95);
    });
    // The bowl is hollow: its shade lies on the side of the light.
    const bowl = at(twin(0, [[0, -72], [42, -48], [67, 4], [69, 34], [49, 83], [0, 104]]));
    a.flat(move(bowl, 2, 3), '#FFFFFF', 0.9);
    a.flat(bowl, silver.deep);
    a.clip(bowl, () => {
      a.flat(move(bowl, 5, 6), a.linear([[0, '#929AB3'], [0.42, '#BEC4D4'], [0.8, '#EFF1F8'], [1, '#FFFFFF']], 45));
      a.line(at('M24 84C50 66 56 30 50 2'), '#FFFFFF', 12, 0.95);
      a.line(at('M53 -22L53 -21'), '#FFFFFF', 11, 0.9);
    });
  }),
];

/** Where a point of the turned drawing lies on the canvas. */
function spot(at: (d: string) => string, x: number, y: number): Point {
  const [px, py] = at(`${x} ${y}`).split(' ').map(Number);
  return [px, py];
}

