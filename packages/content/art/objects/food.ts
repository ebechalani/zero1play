/**
 * Food from the kitchen and the bakery. One picture is one thing, so that they can also be counted.
 */
import { object } from '../define.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { blob, ellipse, mix, polygon, RAMPS, roundRect, type Art, type Ramp } from '../../../art/src/kit.ts';
import { smoothLine } from '../../../art/src/scenery.ts';

/** Repeats the shade crescent over flat markings, so that stripes and prints turn with the body `d`. Use it inside a solid. */
function dusk(a: Art, d: string, size: number, color: string, opacity = 0.3) {
  for (const reach of [1, 0.55])
    a.raw(`<path fill="${color}" fill-rule="evenodd" opacity="${opacity}" transform="translate(${round(-size * reach)} ${round(-size * reach * 1.15)})" d="M-99 -99H700V700H-99Z${d}"/>`);
}

/**
 * A ball of ice cream that melts over what is below. `drips` lists the drips from right to left as [width, depth].
 * The valleys between them are round, so that the shade runs around every drip without a break.
 */
function scoop(cx: number, cy: number, r: number, drips: [number, number][]): string {
  const p = (...values: number[]) => values.map(round).join(' ');
  const half = r * 1.05;
  const valley = (2 * half - drips.reduce((sum, [width]) => sum + width, 0)) / (drips.length - 1);
  const hem = (x: number) => cy + r * 0.3 + r * 0.14 * (1 - ((x - cx) / half) ** 2);
  const bow = (from: number, to: number, depth: number) => `C${p(from, hem(from) + depth, to, hem(to) + depth, to, hem(to))}`;
  let x = cx + half;
  let d = `M${p(cx - r, cy)}A${r} ${r} 0 0 1 ${p(cx + r, cy)}C${p(cx + r, cy + r * 0.12, x, cy + r * 0.16, x, hem(x))}`;
  drips.forEach(([width, depth], i) => {
    d += bow(x, x - width, depth);
    x -= width;
    if (i === drips.length - 1) return;
    d += bow(x, x - valley, valley * -0.55);
    x -= valley;
  });
  return `${d}C${p(x, cy + r * 0.16, cx - r, cy + r * 0.12, cx - r, cy)}Z`;
}

/** A piped rosette of cream with a cherry on top. */
function rosette(a: Art, x: number, y: number, s = 1) {
  a.solid(put('M-30 4C-36 -8 -28 -17 -20 -18C-20 -28 -10 -34 0 -34C10 -34 20 -28 20 -18C28 -17 36 -8 30 4C22 14 -22 14 -30 4Z', x, y, 0, s), 'cream', { shade: 0.14 });
  a.ball(x, y - 36 * s, 15 * s, 15 * s, 'red', { shade: 0.12 });
}

const HOLE = { dark: '#E08C15', lit: '#F8B733' };

/** A hole in cheese: the wall towards the light lies in shade, the far wall catches it. */
function hole(a: Art, x: number, y: number, rx: number, ry: number) {
  a.clip(ellipse(x, y, rx, ry), () => {
    a.dot(x, y, rx, ry, HOLE.dark);
    a.dot(x + rx * 0.18, y + ry * 0.24, rx, ry, HOLE.lit);
  });
}

export default [
  object('bread', (a) => {
    const crust: Ramp = { light: '#FFD79E', base: '#EBA654', deep: '#C4732F', shade: '#8E4A22' };
    const crumb: Ramp = { light: '#FFFCF2', base: '#FFF1D2', deep: '#F4D3A0', shade: '#D9AE7C' };
    const slice = 'M-70 -124C-40 -134 40 -134 70 -124C126 -114 132 -46 96 -20C90 -14 90 -6 90 4L90 98C90 118 80 126 62 126L-62 126C-80 126 -90 118 -90 98L-90 4C-90 -6 -90 -14 -96 -20C-132 -46 -126 -114 -70 -124Z';
    a.solid('M96 180C140 158 290 126 366 114C420 106 454 112 470 138C488 170 482 208 460 226C452 232 452 240 452 250L452 346C452 366 444 376 426 381L252 420C240 423 232 424 222 424L120 410Z', crust, {
      shade: 0.05,
      inside: () => {
        // The straight side below the dome lies in shade.
        const fold = 'M240 290C330 272 404 252 476 220';
        a.flat(`${fold}L480 400L230 440Z`, a.linear([[0, mix(crust.base, crust.deep, 0.22)], [1, mix(crust.base, crust.deep, 0.6)]], 14));
        a.line(fold, crust.deep, 8, 0.75);
        a.line('M470 240C464 250 462 256 462 268L462 350C462 372 450 384 430 388L240 432', crust.deep, 26, 0.8);
        for (const [x, y, angle] of [[288, 178, -50], [348, 163, -52], [406, 150, -54]] as const) {
          a.flat(put('M-36 0C-18 -14 18 -14 36 0C18 11 -18 11 -36 0Z', x + 2, y + 3, angle), crust.deep, 0.45);
          a.flat(put('M-34 0C-18 -12 18 -12 34 0C18 9 -18 9 -34 0Z', x, y, angle), '#FFE6BC');
        }
      },
    });
    a.solid(put(slice, 166, 298), { ...crust, light: '#E39A4B', base: '#C97C36', deep: '#A85C26' }, { shade: 0.04 });
    a.solid(put(slice, 166, 299, 0, 0.87), crumb, {
      shade: 0.045,
      inside: () => {
        for (const [x, y, rx, ry, turn] of [[116, 232, 7, 5, 20], [150, 214, 5, 4, 0], [196, 226, 8, 5, -20], [224, 252, 5, 4, 10], [104, 270, 5, 6, 0], [138, 264, 9, 6, 30], [182, 272, 5, 4, 0], [120, 318, 6, 8, 10], [160, 312, 5, 4, 0], [204, 318, 8, 6, -30], [140, 356, 8, 5, 15], [182, 360, 6, 5, 0], [112, 384, 5, 4, 0], [212, 372, 5, 7, 0], [158, 390, 7, 4, 0]] as const) a.dot(x, y, rx, ry, crumb.deep, 0.75, turn);
      },
    });
  }),

  object('cheese', (a) => {
    const paint: Ramp = { light: '#FFE978', base: '#FFCF38', deep: '#F5A21E', shade: '#C9720F' };
    // Two of the holes were cut through, so they show in the outline as well.
    const wedge = 'M56 252L334 104Q352 95 366 109L462 206Q472 216 472 230L472 286C440 284 438 342 472 342L472 408Q472 424 456 425L300 432C300 392 232 392 230 435L62 442Q44 443 44 426L44 272Q44 258 56 252Z';
    a.solid(wedge, paint, {
      shade: 0.05,
      inside: () => {
        a.flat('M30 264L30 240L352 60L500 226Z', a.linear([[0, '#FFF7C4'], [1, '#FFE480']], 60));
        a.line('M36 263L486 225', '#FFF9DA', 5, 0.9);
        hole(a, 128, 350, 34, 34);
        hole(a, 236, 316, 21, 20);
        hole(a, 346, 346, 42, 40);
        hole(a, 420, 268, 14, 13);
        hole(a, 176, 410, 14, 13);
        hole(a, 418, 392, 17, 16);
        hole(a, 226, 214, 34, 13);
        hole(a, 342, 156, 28, 12);
        hole(a, 372, 206, 20, 8);
      },
    });
    a.shine(66, 300, 5, 18, 0, 0.65);
  }),

  object('egg', (a) => {
    const shell: Ramp = { light: '#FFFAF1', base: '#FFE4C6', deep: '#F0BB8E', shade: '#C98A5E' };
    const { turquoise } = RAMPS;
    const lip: Ramp = { ...turquoise, base: mix(turquoise.base, turquoise.light, 0.4) };
    // The far side of the cup, the egg, then the near side.
    a.solid(ellipse(256, 270, 158, 40), lip, { shade: 0.06 });
    a.dot(256, 272, 140, 30, turquoise.shade);
    a.solid('M256 34C330 34 378 144 378 226C378 302 326 348 256 348C186 348 134 302 134 226C134 144 182 34 256 34Z', shell, {
      shade: 0.08,
      inside: () => a.dot(256, 310, 170, 66, glow(a, '#D98F63', 0.8)),
    });
    a.shine(192, 150, 18, 46, 24, 0.85);
    a.shine(172, 216, 8, 14, 14, 0.6);
    a.solid('M222 384C230 418 198 432 160 440C140 446 140 468 158 472C220 482 292 482 354 472C372 468 372 446 352 440C314 432 282 418 290 384Z', 'turquoise', { shade: 0.1, inside: () => a.dot(256, 402, 60, 22, glow(a, turquoise.shade, 0.7)) });
    const bowl = 'M108 284C116 366 178 410 256 410C334 410 396 366 404 284C366 318 146 318 108 284Z';
    a.solid(bowl, 'turquoise', {
      shade: 0,
      inside: () => {
        a.dot(256, 312, 176, 26, glow(a, turquoise.shade, 0.75));
        a.line('M88 322C150 374 362 374 424 322', '#FFFFFF', 13, 0.95);
        for (const [x, y] of [[186, 381], [232, 391], [280, 391], [326, 381]] as const) a.dot(x, y, 7, 6.5, '#FFFFFF', 0.95);
        dusk(a, bowl, 13, turquoise.shade, 0.24);
      },
    });
    a.solid('M98 270C98 262 102 260 108 266C128 296 194 302 256 302C318 302 384 296 404 266C410 260 414 262 414 270C414 300 336 324 256 324C176 324 98 300 98 270Z', lip, { shade: 0.1 });
    a.line('M126 291C142 300 158 305 176 308', '#FFFFFF', 6, 0.75);
  }),

  object('milk', (a) => {
    const glass: Ramp = { light: '#DCEDFD', base: '#C3DEF8', deep: '#94BFEA', shade: '#7BA9D9' };
    const milk: Ramp = { light: '#FFFFFF', base: '#FBFCFF', deep: '#D9E3F8', shade: '#A9B7E2' };
    const { blue, ink } = RAMPS;
    a.solid('M202 88L310 88L310 140C310 184 384 196 384 274L384 428C384 462 366 478 332 478L180 478C146 478 128 462 128 428L128 274C128 196 202 184 202 140Z', glass, { shade: 0.05 });
    const inner = 'M215 134C240 142 272 142 297 134L297 146C297 194 370 208 370 278L370 424C370 452 356 464 328 464L184 464C156 464 142 452 142 424L142 278C142 208 215 194 215 146Z';
    a.solid(inner, milk, {
      shade: 0,
      inside: () => {
        for (const patch of [
          blob([[120, 300], [172, 286], [210, 306], [208, 344], [178, 356], [164, 388], [120, 392]], 0.95),
          blob([[304, 236], [342, 222], [390, 244], [390, 330], [350, 330], [336, 296], [300, 274]], 0.95),
          blob([[240, 392], [282, 366], [318, 386], [324, 424], [292, 450], [248, 444], [224, 420]], 0.95),
          blob([[222, 234], [252, 222], [270, 246], [256, 274], [228, 268]], 0.95),
        ]) a.flat(patch, mix(ink.base, ink.light, 0.12));
        dusk(a, inner, 16, '#8EA6E4', 0.24);
      },
    });
    a.line('M135 330L135 276C135 239 153 217 172 199M135 350L135 360', '#FFFFFF', 6, 0.95);
    a.solid(roundRect(192, 82, 128, 26, 13), glass, { shade: 0.16 });
    a.solid(roundRect(184, 34, 144, 62, 22), 'blue', {
      shade: 0.12,
      inside: () => {
        a.flat(roundRect(170, 22, 172, 32, 16), blue.light, 0.35);
        a.line([206, 226, 246, 266, 286, 306].map((x) => `M${x} 66L${x} 84`).join(''), blue.deep, 6, 0.8);
      },
    });
    a.shine(214, 45, 16, 5, 0, 0.75);
  }),

  object('cake', (a) => {
    const { pink, sky, coral } = RAMPS;
    const sponge: Ramp = { light: '#FFEFC9', base: '#F9D595', deep: '#E3A45C', shade: '#C98A4B' };
    a.solid(ellipse(256, 438, 216, 42), 'sky', { shade: 0.16 });
    a.dot(256, 428, 186, 30, sky.deep, 0.5);
    const body = 'M86 236C86 186 426 186 426 236L426 400C426 456 86 456 86 400Z';
    a.solid(body, sponge, {
      shade: 0,
      inside: () => {
        a.line('M76 346C120 404 392 404 436 346', '#FFF9EA', 26);
        a.line('M76 364C120 420 392 420 436 364', coral.base, 9);
        a.dot(256, 300, 200, 60, glow(a, '#D9824A', 0.55));
        dusk(a, body, 13, sponge.shade, 0.26);
      },
    });
    const icing = 'M82 228C82 176 430 176 430 228L430 292C430 324 392 324 392 294C392 274 354 278 354 302C354 346 312 346 312 310C312 288 276 290 276 316C276 356 232 356 232 316C232 290 196 288 196 308C196 336 156 336 156 302C156 278 122 276 122 294C122 324 82 324 82 292Z';
    a.solid(icing, 'pink', {
      shade: 0.045,
      inside: () => {
        a.dot(256, 226, 166, 38, mix(pink.base, pink.light, 0.55));
        const sprinkle = (list: [number, number, number][]) => list.map(([x, y, t]) => put('M-5 0L5 0', x, y, t)).join('');
        a.line(sprinkle([[104, 292, 60], [174, 300, 30], [222, 276, -35], [254, 326, 70], [296, 280, 20], [336, 304, -50], [410, 290, 40]]), '#FFFFFF', 6.5, 0.95);
        a.line(sprinkle([[124, 262, -20], [152, 276, 15], [190, 268, 70], [258, 292, 10], [334, 270, 80], [372, 268, -15], [408, 258, 25]]), '#FFE08A', 6.5);
      },
    });
    a.shine(98, 252, 5, 15, 6, 0.6);
    for (const [x, y] of [[168, 206], [344, 206]] as const) rosette(a, x, y, 0.8);
    const wax = roundRect(240, 102, 32, 126, 16);
    a.solid(wax, 'turquoise', {
      shade: 0,
      inside: () => {
        for (const y of [112, 146, 180, 214]) a.line(`M232 ${y + 14}L280 ${y - 14}`, '#FFFFFF', 11, 0.95);
        dusk(a, wax, 6, RAMPS.turquoise.shade, 0.25);
      },
    });
    a.line('M256 106L256 88', RAMPS.ink.base, 5);
    a.solid('M256 28C276 54 284 66 280 80C276 98 236 98 232 80C228 66 240 56 256 28Z', 'yellow', { shade: 0.12, inside: () => a.dot(256, 84, 12, 16, '#FFF6D0') });
    for (const [x, y] of [[116, 226], [396, 226], [186, 246], [326, 246]] as const) rosette(a, x, y, 0.95);
    rosette(a, 256, 254, 1);
  }),

  object('ice-cream', (a) => {
    const vanilla: Ramp = { light: '#FFFBE8', base: '#FFECB8', deep: '#F5C878', shade: '#D99A4E' };
    const waffle: Ramp = { light: '#FFDFA6', base: '#F0B261', deep: '#C98242', shade: '#8E5A34' };
    const { pink } = RAMPS;
    a.solid('M148 250L364 250L275 462C267 480 245 480 237 462Z', waffle, {
      shade: 0.06,
      inside: () => {
        const down = [0, 1, 2, 3, 4, 5].map((i) => `M${115 + i * 42} 244L${222 + i * 42} 496`).join('');
        const up = [0, 1, 2, 3, 4, 5].map((i) => `M${397 - i * 42} 244L${290 - i * 42} 496`).join('');
        a.line(put(down + up, 2.5, 3), waffle.deep, 7, 0.75);
        a.line(down + up, mix(waffle.base, waffle.light, 0.65), 5);
        a.dot(256, 270, 130, 54, glow(a, waffle.shade, 0.75));
      },
    });
    a.solid(scoop(256, 222, 112, [[42, 30], [46, 34], [40, 66], [42, 32]]), 'pink', {
      shade: 0.06,
      inside: () => a.dot(256, 166, 124, 44, glow(a, pink.shade, 0.7)),
    });
    a.solid(scoop(256, 126, 90, [[36, 26], [34, 50], [38, 28], [34, 24]]), vanilla, {
      shade: 0.06,
      inside: () => {
        const sprinkles = [[220, 80, 40], [288, 74, -30], [252, 102, 80], [304, 114, 20], [204, 124, -20], [268, 136, 35], [322, 144, 75], [230, 148, 10]].map(([x, y, t]) => put('M-5 0L5 0', x, y, t));
        a.line(sprinkles.filter((_, i) => i % 2 === 0).join(''), pink.base, 7);
        a.line(sprinkles.filter((_, i) => i % 2 === 1).join(''), RAMPS.turquoise.base, 7);
      },
    });
    a.shine(190, 94, 10, 24, 34, 0.85);
    a.shine(160, 214, 7, 19, 16, 0.6);
    a.ball(256, 46, 21, 21, 'red', { shade: 0.1 });
  }),

  object('honey', (a) => {
    a.group('translate(4 8)', () => {
      const honey: Ramp = { light: '#FFE08A', base: '#FBB024', deep: '#E2821A', shade: '#B65B12' };
      const glass: Ramp = { light: '#FFFFFF', base: '#DCEBFA', deep: '#A9CBEB', shade: '#7BA9D9' };
      const { sky, ink } = RAMPS;
      a.solid('M122 180L358 180C360 226 398 232 398 292L398 408C398 456 372 478 328 478L152 478C108 478 82 456 82 408L82 292C82 232 120 226 122 180Z', glass, { shade: 0.05 });
      a.solid('M158 236C210 248 270 248 322 236C334 233 342 236 350 244C366 260 383 268 383 300L383 406C383 446 362 463 326 463L154 463C118 463 97 446 97 406L97 300C97 268 114 260 130 244C138 236 146 233 158 236Z', honey, { shade: 0.06 });
      a.line('M112 312C112 294 118 282 128 274', '#FFFFFF', 13, 0.75);
      a.line('M112 342L112 358', '#FFFFFF', 13, 0.75);
      const label = (s: number): string => polygon([[0, -93], [82, -47], [82, 47], [0, 93], [-82, 47], [-82, -47]].map(([x, y]): Point => [240 + x * s, 358 + y * s]), 0.2);
      a.solid(label(1), 'cream', { shade: 0.05, inside: () => a.line(label(0.86), honey.base, 4, 0.7) });
      for (const [x, turn] of [[227, -24], [260, 20]] as const) a.solid(put('M0 26C-20 14 -18 -26 0 -28C18 -26 20 14 0 26Z', x, 327, turn), { light: '#FFFFFF', base: mix(sky.light, sky.base, 0.5), deep: sky.base, shade: sky.deep }, { shade: 0.12 });
      a.line('M200 357C196 347 190 343 182 343M210 355C210 345 206 339 200 335', ink.base, 4.5);
      a.ball(205, 368, 15, 15, 'ink', { gloss: false });
      const bee = ellipse(250, 370, 44, 30);
      a.solid(bee, 'yellow', { shade: 0, inside: () => { a.line('M234 332C226 358 226 382 234 408M260 332C252 358 252 382 260 408M285 332C277 358 277 382 285 408', ink.base, 12); dusk(a, bee, 6, RAMPS.yellow.shade, 0.35); } });
      // The rim, the honey in it and the dipper: a core with five rings.
      a.solid(ellipse(240, 182, 128, 37), glass, { shade: 0.12 });
      a.dot(240, 183, 105, 26, honey.shade);
      a.dot(241, 189, 101, 20, honey.base);
      a.group('rotate(-36 262 140)', () => {
        a.pill(262, 128, 184, 22, 'wood', { gloss: false, shade: 0.2 });
        a.pill(208, 121, 78, 36, RAMPS.bark, { gloss: false });
        for (const [x, h] of [[206, 52], [225, 72], [245, 82], [265, 74], [284, 52]] as const) a.pill(x - 8, 139 - h / 2, 16, h, 'wood', { gloss: false, shade: 0.12 });
      });
      a.flat('M170 192C180 180 204 178 218 182C234 172 262 172 276 182C292 180 306 186 312 194C292 210 192 210 170 192Z', honey.base);
      a.dot(226, 188, 24, 4.5, honey.light, 0.9, -3);
      // One slow drop runs over the rim.
      a.solid('M158 190C176 198 202 202 222 202C216 214 212 226 212 244C212 262 215 274 209 286C203 296 185 296 179 286C172 274 177 258 175 242C173 222 168 204 158 190Z', { ...honey, light: '#FFD465' }, { shade: 0.09 });
      a.shine(186, 252, 4.5, 17, 0, 0.8);
    });
  }),

  object('cookie', (a) => {
    const dough: Ramp = { light: '#FFE0B0', base: '#EEB36C', deep: '#C27D3B', shade: '#8A4E24' };
    const chip: Ramp = { light: '#A06E55', base: '#613A2A', deep: '#40231C', shade: '#2C1713' };
    // Slightly uneven, as if a hand had rolled it.
    const at = (turn: number): Point => {
      const r = 208 + 2.6 * Math.sin(rad(turn * 3 + 40)) + 1.6 * Math.sin(rad(turn * 5));
      return [round(256 + r * Math.cos(rad(turn))), round(258 + r * Math.sin(rad(turn)))];
    };
    const rim = Array.from({ length: 21 }, (_, i) => at(-10 + i * 15));
    const bite = `A31 31 0 0 0 340 130A33 33 0 0 0 374 176A32 32 0 0 0 414 208A30 30 0 0 0 ${rim[0].join(' ')}`;
    a.clip(`${smoothLine(rim)}${bite}Z`, () => {
      a.solid(blob(Array.from({ length: 18 }, (_, i) => at(i * 20)), 1), dough, { shade: 0.055 });
      a.line(`M${rim[20].join(' ')}${bite}`, '#FFE6BE', 20);
      for (const [x, y, r] of [[196, 214, 5], [196, 108, 4], [336, 268, 5], [170, 350, 5], [302, 376, 5], [96, 214, 4], [268, 168, 4], [430, 334, 4], [238, 344, 4]] as const) a.dot(x, y, r, r * 0.8, dough.deep, 0.55);
      for (const [x, y, r] of [[212, 162, 5], [300, 240, 5], [232, 272, 4], [128, 302, 5], [332, 328, 5], [206, 372, 4], [286, 438, 5], [404, 330, 4], [92, 270, 4], [172, 104, 4], [104, 330, 4], [348, 210, 4]] as const) a.dot(x, y, r, r * 0.8, '#FFE9C8', 0.95);
    });
    for (const [x, y, r, turn] of [[150, 150, 27, 0], [252, 108, 23, 40], [106, 246, 22, 80], [222, 224, 32, 20], [306, 190, 21, 60], [404, 272, 27, 10], [180, 296, 24, 50], [286, 312, 30, 100], [134, 376, 24, 30], [366, 374, 25, 70], [236, 416, 26, 0]] as const) {
      const shape = put(blob([0, 72, 144, 216, 288].map((step, i): Point => [x + Math.cos(rad(step + turn)) * r * (i % 2 ? 1 : 0.86), y + Math.sin(rad(step + turn)) * r * (i % 2 ? 0.92 : 0.8)]), 1.05), 0, 0);
      a.flat(put(shape, 3, 5), dough.deep, 0.7);
      a.solid(shape, chip, { shade: 0.14 });
      a.shine(x - r * 0.32, y - r * 0.36, r * 0.24, r * 0.13, -30, 0.75);
    }
  }),
];
