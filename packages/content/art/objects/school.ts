/**
 * Things of the classroom. One picture is one thing, so that they can also be counted.
 */
import { oval, trace } from './animals-wild.ts';
import { object } from '../define.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { facet, mass } from './nature.ts';
import { bar, hull, NIGHT, STEEL } from './vehicles.ts';
import { blob, mix, RAMPS, star, type Ramp } from '../../../art/src/kit.ts';

const PAPER: Ramp = { light: '#FFFFFF', base: '#FFFDF6', deep: '#EAD9BC', shade: '#C9AE88' };
const GOLD: Ramp = { light: '#FFEDB0', base: '#FFC93F', deep: '#EF9420', shade: '#B9610F' };
const TIMBER: Ramp = { light: '#D9A06E', base: '#A8693F', deep: '#7F4A33', shade: '#57312B' };

type Place = [longitude: number, latitude: number];

/** The half of the earth with the two Americas, in degrees. Simplified as if it were cut out of vinyl. */
const LANDS: Place[][] = [
  // North and Central America
  [[-148, 69], [-128, 70], [-110, 68], [-95, 69], [-82, 68], [-92, 60], [-82, 55], [-79, 52], [-77, 60], [-65, 59], [-56, 52], [-66, 49], [-64, 45], [-70, 43], [-75, 38], [-81, 31], [-80, 25.5], [-83, 29.6], [-90, 29.4], [-97, 27], [-97, 21], [-91, 18.6], [-87, 21.4], [-88, 16], [-83.4, 14.6], [-82.6, 9.4], [-77.4, 8.4], [-80, 7.4], [-86, 11.4], [-94, 16], [-105, 20], [-112, 30], [-117.4, 33], [-124, 40], [-124, 48], [-134, 58], [-146, 61]],
  // South America
  [[-77.4, 8.4], [-72, 12], [-62, 10.4], [-50, 1], [-44, -2.4], [-35.2, -5.6], [-35.4, -9.6], [-39, -14], [-40.4, -21.6], [-48.4, -26], [-53.6, -34], [-58, -38], [-65, -42], [-69, -52], [-74, -48], [-71, -28], [-70, -18], [-81, -5]],
  // Greenland
  [[-44, 60], [-32, 68], [-20, 71], [-18, 77], [-28, 83], [-58, 82], [-70, 77], [-54, 70], [-52, 64]],
  // Cuba and Hispaniola
  [[-84.6, 21.9], [-79, 23], [-74.4, 20.2], [-78, 20]],
  [[-74, 18.4], [-72, 19.9], [-68.6, 18.6], [-71.4, 17.8]],
  // West Africa
  [[-6, 35.8], [3, 37], [10.5, 37.2], [20, 32], [20, 4], [9.4, 3.6], [4.4, 6.2], [-4, 5], [-7.8, 4.4], [-13.2, 9], [-17.2, 14.6], [-16.6, 21], [-13, 27.8], [-9.8, 31]],
];

/** The same outline run through backwards. Behind another shape in one path, it cuts a hole into it. */
function backwards(d: string): string {
  const [first, ...curves] = d.replace('Z', '').split(/[MC]/).filter(Boolean).map((part) => part.match(/-?[\d.]+ -?[\d.]+/g)!);
  const points = [first, ...curves].flat().reverse();
  return `M${points[0]}${curves.map((_, i) => `C${points.slice(i * 3 + 1, i * 3 + 4).join(' ')}`).join('')}Z`;
}

/** Short lines that follow the page of an open book: how far down they are, and how long. */
type Row = readonly [y: number, length: number];

export default [
  object('book', (a) => a.group('translate(0 -26)', () => {
    const { coral, turquoise, leaf, yellow, bark, forest } = RAMPS;
    // The cover, and the ribbon that comes out between the pages.
    hull(a, 'M34 102C34 88 44 80 56 80L230 88L256 98L282 88L456 80C468 80 478 88 478 102L494 398C495 414 486 424 470 424L288 434C274 446 238 446 224 434L42 424C26 424 17 414 18 398Z', coral, 13);
    mass(a, 'M240 420L272 420L276 492L257 476L238 492Z', turquoise, 5);
    // Every layer of pages lies a little further in than the one below it.
    const page = (side: number, lift: number) => {
      const x = (v: number) => round(256 + side * v);
      const out = lift * 0.4;
      return `M${x(0)} ${146 - lift}C${x(44)} ${112 - lift} ${x(126)} ${104 - lift} ${x(196 - out)} ${114 - lift}C${x(202 - out)} ${115 - lift} ${x(205 - out)} ${118 - lift} ${x(205 - out)} ${124 - lift}L${x(221 - out)} ${386 - lift}C${x(221 - out)} ${394 - lift} ${x(217 - out)} ${398 - lift} ${x(209 - out)} ${397 - lift}C${x(128)} ${386 - lift} ${x(44)} ${390 - lift} ${x(0)} ${420 - lift}Z`;
    };
    for (const side of [-1, 1]) {
      a.flat(page(side, -5), coral.shade, 0.35);
      for (const [lift, color] of [[0, PAPER.shade], [3, PAPER.light], [6, PAPER.shade], [9, PAPER.light], [11, PAPER.shade]] as const) a.flat(page(side, lift), color);
      a.flat(page(side, 14), side < 0 ? a.linear([[0, '#FFFFFF'], [0.55, '#FFFCF3'], [0.8, '#F3E4CB'], [1, '#D2B48C']], 0) : a.linear([[0, '#DDC4A0'], [0.2, '#F8ECD8'], [0.45, '#FFFEFA'], [1, '#FFF8EA']], 0));
    }
    // Lines and pictures bend with the paper. `u` runs from the fold (0) to the outer edge (1).
    const on = (side: number, u: number, y: number): Point => {
      const lift = 34 * Math.sin(Math.min(1, u * 1.35) * (Math.PI / 2)) - 10 * u * u;
      return [round(256 + side * u * (200 + (y - 90) * 0.057)), round(y + 26 - lift)];
    };
    const row = (side: number, y: number, from: number, to: number) => trace([0, 0.33, 0.66, 1].map((t) => on(side, from + (to - from) * t, y)));
    const rows = (side: number, list: Row[]) => a.line(list.map(([y, length]) => (side < 0 ? row(-1, y, 0.86, 0.86 - length) : row(1, y, 0.16, 0.16 + length))).join(''), '#AAB6E3', 9);
    rows(-1, [[304, 0.7], [329, 0.7], [354, 0.44]]);
    rows(1, [[128, 0.7], [153, 0.7], [178, 0.48], [224, 0.7], [249, 0.7], [274, 0.7], [299, 0.36]]);
    const edge = (y: number) => [0.86, 0.62, 0.38, 0.15].map((u) => on(-1, u, y));
    const field = `${trace(edge(122))}${trace(edge(276).reverse()).replace('M', 'L')}Z`;
    a.clip(field, () => {
      a.flat(field, a.linear([[0, '#74C6FF'], [1, '#D8F2FF']]));
      a.ball(116, 160, 20, 20, yellow, { gloss: false, shade: 0.12 });
      mass(a, 'M40 242C88 190 134 198 250 258L250 330L40 330Z', { ...leaf, light: '#D5F19A', base: '#8FD460', deep: '#5CB650' }, 6);
      a.line('M178 244L178 204', bark.base, 9);
      a.ball(178, 186, 25, 28, forest, { gloss: false, shade: 0.1 });
      mass(a, 'M40 272C110 246 176 260 250 286L250 330L40 330Z', leaf, 6);
    });
    // A flower at the foot of the right page.
    const [x, y] = on(1, 0.68, 340);
    a.line(`M${x} ${y + 28}L${x} ${y}`, leaf.deep, 7);
    for (let i = 0; i < 5; i++) a.dot(x + 17 * Math.cos(rad(i * 72 - 90)), y - 6 + 17 * Math.sin(rad(i * 72 - 90)), 12, 12, coral.base);
    a.dot(x, y - 6, 10, 10, yellow.base);
  })),

  object('pencil', (a) => {
    const { yellow, pink } = RAMPS;
    const at = (d: string) => put(d, 254, 258, 135);
    const [half, ridge] = [50, 17];
    mass(a, at(`M-258 -46C-282 -46 -296 -30 -296 0C-296 30 -282 46 -258 46L-206 46L-206 -46Z`), pink, 10);
    a.shine(...(at('-268 26').split(' ').map(Number) as Point), 7, 17, 45, 0.7);
    mass(a, at(facet([[-226, -52, 8], [-150, -52, 8], [-150, 52, 8], [-226, 52, 8]])), STEEL, 9, () => {
      a.flat(at('M-240 -60L-140 -60L-140 -20L-240 -20Z'), STEEL.deep, 0.6);
      a.line(at('M-212 -58L-212 58M-194 -58L-194 58M-176 -58L-176 58'), STEEL.deep, 6, 0.85);
      a.line(at('M-207 -20L-207 58M-189 -20L-189 58M-171 -20L-171 58'), '#FFFFFF', 4, 0.9);
    });
    // The sharpened end: a wooden cone with the lead in it.
    const wood: Ramp = { light: '#FFF2D8', base: '#F9D7A2', deep: '#D99F62', shade: '#A87040' };
    mass(a, at('M140 -50L286 -9C294 -6 294 6 286 9L140 50Z'), wood, 10, () => {
      a.line(at('M170 -26L232 -13M176 6L226 5'), wood.deep, 4, 0.45);
      const lead = 'M244 -30C250 -12 236 -4 242 6C246 14 240 20 244 30L310 30L310 -30Z';
      a.clip(at(lead), () => mass(a, at('M140 -50L286 -9C294 -6 294 6 286 9L140 50Z'), NIGHT, 8));
    });
    // Three of the six sides show. The knife left a round edge on each of them.
    const body = `M-158 ${-half}L146 ${-half}C166 ${-half + 6} 166 ${-ridge - 6} 146 ${-ridge}C172 ${-ridge + 8} 172 ${ridge - 8} 146 ${ridge}C166 ${ridge + 6} 166 ${half - 6} 146 ${half}L-158 ${half}Z`;
    a.clip(at(body), () => {
      a.flat(at(body), a.linear([[0, '#FFD65A'], [1, yellow.base]], 45));
      a.flat(at(`M-170 -70L190 -70L190 ${-ridge}L-170 ${-ridge}Z`), '#F39A1F');
      a.flat(at(`M-170 -70L190 -70L190 ${-half + 9}L-170 ${-half + 9}Z`), '#E2801A');
      a.flat(at(`M-170 ${ridge}L190 ${ridge}L190 70L-170 70Z`), '#FFE48C');
      a.line(at(`M-140 ${ridge + 14}L60 ${ridge + 14}M84 ${ridge + 14}L92 ${ridge + 14}`), '#FFFFFF', 8, 0.8);
      a.flat(at('M-158 -70L-140 -70L-140 70L-158 70Z'), '#C9620F', 0.35);
    });
  }),

  object('backpack', (a) => {
    const { turquoise, coral, yellow } = RAMPS;
    const back: Ramp = { ...turquoise, light: turquoise.base, base: turquoise.deep, deep: turquoise.shade };
    // Straps and handle.
    for (const side of [-1, 1]) {
      const x = (v: number) => 256 + side * v;
      a.tube(`M${x(120)} 190C${x(196)} 214 ${x(214)} 300 ${x(206)} 380C${x(202)} 420 ${x(180)} 444 ${x(150)} 448`, 30, back, { gloss: side < 0 });
    }
    a.tube('M204 88C200 18 312 18 308 88', 25, NIGHT);
    for (const side of [-1, 1]) mass(a, side < 0 ? bar(48, 292, 80, 148, 34) : bar(384, 292, 80, 148, 34), back, 9);
    const body = 'M84 208C84 114 156 62 256 62C356 62 428 114 428 208L428 420C428 456 406 478 372 478L140 478C106 478 84 456 84 420Z';
    mass(a, body, turquoise, 16, () => {
      a.dot(256, 482, 230, 60, glow(a, turquoise.shade, 0.55));
      // The zip runs over the top: a dark tape with light teeth.
      const zip = 'M118 238C118 150 168 108 256 108C344 108 394 150 394 238';
      a.line(zip, turquoise.shade, 17, 0.9);
      a.raw(`<path d="${zip}" fill="none" stroke="${yellow.light}" stroke-width="7" stroke-dasharray="4 6"/>`);
    });
    a.shine(139, 121, 9, 27, 50, 0.7);
    a.shine(106, 170, 6, 12, 22, 0.55);
    mass(a, star(256, 204, 50, 27, 5, -90, 0.32), yellow, 6);
    // Front pocket with its own zip.
    const pocket = 'M122 320C122 296 138 282 162 282L350 282C374 282 390 296 390 320L390 412C390 438 374 454 348 454L164 454C138 454 122 438 122 412Z';
    a.flat(put(pocket, 4, 9), turquoise.shade, 0.45);
    mass(a, pocket, coral, 12, () => {
      a.line('M110 326L402 326', coral.shade, 15, 0.85);
      a.raw(`<path d="M110 326L402 326" fill="none" stroke="${yellow.light}" stroke-width="6" stroke-dasharray="4 6"/>`);
      a.raw(`<path d="M142 352L142 408C142 424 152 434 168 434L344 434C360 434 370 424 370 408L370 352" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-dasharray="9 9" opacity=".6"/>`);
    });
    // Pulls that hang from both zips.
    for (const [x, y, turn] of [[394, 236, -8], [172, 326, 6]] as const) {
      mass(a, put(bar(-10, 8, 20, 48, 10), x, y, turn), yellow, 5);
      a.ball(x, y + 2, 13, 11, STEEL, { gloss: false, shade: 0.14 });
    }
  }),

  object('scissors', (a) => {
    const { purple } = RAMPS;
    const [x, y, lean] = [280, 262, 14];
    // One half: its blade stands above the screw, and its handle swings to the other side below it.
    const half = (side: number, paint: Ramp) => {
      const at = (d: string) => put(d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, px, py) => `${round(-side * Number(px))} ${py}`), x, y, lean + side * 15, 1.05);
      mass(a, at('M-22 -20L-26 -40C-28 -104 -20 -164 -4 -204C2 -218 16 -214 17 -200L20 -20Z'), STEEL, 7, () => a.flat(at('M4 60L4 -230L40 -230L40 60Z'), '#FFFFFF', 0.75));
      const [loop, hole] = [[60, 74], [34, 48]].map(([rx, ry]) => at(put(oval(0, 0, rx, ry), 66, 146, -14)));
      // Grip and neck are one piece of plastic with a hole in it.
      hull(a, `${loop}${at('M-26 -34C-26 -46 22 -46 22 -34L24 30C28 60 44 74 60 84L20 116C-10 84 -24 40 -26 -34Z')}${backwards(hole)}`, paint, 9);
    };
    half(-1, { ...purple, light: purple.base, base: '#7747E6', deep: purple.shade });
    half(1, purple);
    a.ball(x, y, 19, 19, STEEL, { shade: 0.12, gloss: false });
    a.line(put('M-9 0L9 0', x, y, lean - 40), STEEL.shade, 5, 0.8);
  }),

  object('ruler', (a) => {
    const { leaf, lime } = RAMPS;
    const at = (d: string) => put(d, 252, 250, -36, 0.92);
    const [plate, hole] = [at(bar(-276, -66, 552, 132, 18)), at(oval(-238, 28, 17, 17))];
    // The thickness of the plate, also inside the hole for the hook.
    a.flat(put(plate + backwards(hole), 5, 12), leaf.shade);
    a.clip(plate + backwards(hole), () => mass(a, plate, leaf, 9, () => {
      // The edge for measuring is ground thin, so it catches the light.
      a.flat(at('M-300 -80L300 -80L300 -6L-300 -6Z'), a.linear([[0, lime.light], [1, '#C5E86A']], 54));
      a.line(at('M-300 -3L300 -3'), leaf.deep, 5, 0.6);
      const marks = (step: (i: number) => boolean, reach: number) => at(Array.from({ length: 41 }, (_, i) => (step(i) ? `M${-250 + i * 12.5} -90L${-250 + i * 12.5} ${reach}` : '')).join(''));
      a.line(marks((i) => i % 2 === 1, -46), leaf.shade, 4);
      a.line(marks((i) => i % 4 === 2, -36), leaf.shade, 5);
      a.line(marks((i) => i % 4 === 0, -22), leaf.shade, 6);
    }));
    a.line(at('M-190 46L70 46M96 46L104 46'), '#FFFFFF', 8, 0.5);
  }),

  object('crayons', (a) => {
    const { red, yellow, blue } = RAMPS;
    const crayon = (x: number, y: number, turn: number, paint: Ramp, paper: string) => {
      const at = (d: string) => put(d, x, y, turn);
      mass(a, at('M-31 -374L-15 -434C-12 -446 12 -446 15 -434L31 -374Z'), paint, 8);
      mass(a, at(bar(-42, -384, 84, 384, 15)), paint, 11);
      // The paper sleeve is wrapped around it.
      mass(a, at(facet([[-45, -342, 4], [45, -342, 4], [45, -38, 4], [-45, -38, 4]])), { ...paint, light: mix(paint.light, '#FFFFFF', 0.3), base: paper }, 11, () => {
        a.line(at('M-60 -316L60 -316M-60 -64L60 -64'), paint.deep, 15);
        a.line(at('M-60 -293L60 -293M-60 -87L60 -87'), paint.deep, 6);
        a.flat(at('M20 -400L60 -400L60 20L20 20Z'), paint.deep, 0.22);
      });
      const [sx, sy] = at('0 -190').split(' ').map(Number);
      a.flat(star(sx, sy, 31, 15, 5, turn - 90, 0.3), '#FFFFFF', 0.92);
      a.line(at('M-29 -326L-29 -236M-29 -210L-29 -204'), '#FFFFFF', 7, 0.5);
    };
    crayon(204, 474, -21, blue, '#5B8DF6');
    crayon(308, 474, 21, red, '#F9716E');
    crayon(256, 486, 0, yellow, '#FFD35C');
  }),

  object('globe', (a) => {
    const ocean: Ramp = { light: '#8FD0FF', base: '#2F86EE', deep: '#1C52C4', shade: '#1E2F86' };
    const { leaf } = RAMPS;
    const [cx, cy, r, lean, tilt] = [236, 206, 152, 23, rad(10)];
    /** A place on the globe, whose axis leans to the right. What is on the far side is moved to the rim. */
    const seen = ([longitude, latitude]: Place): Point => {
      const [l, p] = [rad(longitude + 78), rad(latitude)];
      const x = Math.cos(p) * Math.sin(l);
      const y = Math.cos(tilt) * Math.sin(p) - Math.sin(tilt) * Math.cos(p) * Math.cos(l);
      const near = Math.sin(tilt) * Math.sin(p) + Math.cos(tilt) * Math.cos(p) * Math.cos(l) > 0;
      const reach = r * (near ? 1 : 1.04 / Math.hypot(x, y));
      const [px, py] = [x * reach, -y * reach];
      return [round(cx + px * Math.cos(rad(lean)) - py * Math.sin(rad(lean))), round(cy + px * Math.sin(rad(lean)) + py * Math.cos(rad(lean)))];
    };
    const land = LANDS.map((coast) => put(blob(coast.map(seen), 0.7), 0, 0)).join('');
    /** A point on the axis, above (1) or below (-1) the globe. */
    const pole = (reach: number, side: number): Point => [round(cx + side * reach * Math.sin(rad(lean))), round(cy - side * reach * Math.cos(rad(lean)))];
    const arc = (reach: number, [ax, ay]: Point, [bx, by]: Point) => `M${ax} ${ay}A${reach} ${reach} 0 0 1 ${bx} ${by}`;
    // Foot and stem.
    mass(a, 'M118 460C118 446 130 438 148 432C182 420 306 420 340 432C358 438 370 446 370 460L370 468C370 496 118 496 118 468Z', TIMBER, 9);
    a.dot(244, 448, 104, 15, TIMBER.light, 0.55);
    mass(a, 'M200 446C200 434 218 428 228 418C234 410 234 402 234 386L254 386C254 402 254 410 260 418C270 428 288 434 288 446C288 458 200 458 200 446Z', GOLD, 7);
    // The arm holds the globe at both poles.
    for (const side of [1, -1]) a.tube(`M${pole(140, side).join(' ')}L${pole(180, side).join(' ')}`, 15, STEEL, { gloss: false });
    a.tube(arc(182, pole(182, 1), pole(182, -1)), 25, GOLD, { gloss: false });
    const lit = (turn: number): Point => [round(cx + 176 * Math.cos(rad(turn))), round(cy + 176 * Math.sin(rad(turn)))];
    a.line(arc(176, lit(-54), lit(-12)), '#FFFFFF', 6, 0.75);
    const ball = oval(cx, cy, r, r);
    hull(a, ball, ocean, 17, (coat) => {
      // The net of lines on every school globe, as far as this side of it can be seen.
      const steps = [0, 1, 2, 3, 4, 5, 6];
      const across = [-60, -30, 0, 30, 60].map((latitude) => {
        const reach = Math.min(94, (Math.acos(-Math.tan(tilt) * Math.tan(rad(latitude))) * 180) / Math.PI);
        return trace(steps.map((i) => seen([-78 - reach + (reach * i) / 3, latitude])));
      });
      const upright = [-60, -30, 0, 30, 60].map((longitude) => {
        const low = (-Math.atan(Math.cos(rad(longitude)) / Math.tan(tilt)) * 180) / Math.PI;
        return trace(steps.map((i) => seen([longitude - 78, low + ((89 - low) * i) / 6])));
      });
      a.line([...across, ...upright].join(''), '#FFFFFF', 2.5, 0.3);
      a.flat(put(land, 3, 5), ocean.shade, 0.35);
      coat(land, leaf);
    });
    a.ball(...pole(184, 1), 20, 20, GOLD, { shade: 0.12 });
    a.ball(...pole(184, -1), 18, 18, GOLD, { shade: 0.12, gloss: false });
    a.shine(164, 118, 27, 13, -40, 0.8);
    a.shine(130, 156, 7, 12, 26, 0.55);
  }),

  object('desk-bell', (a) => {
    const { coral } = RAMPS;
    // The foot.
    mass(a, 'M36 408C36 372 134 352 256 352C378 352 476 372 476 408L476 426C476 462 378 482 256 482C134 482 36 462 36 426Z', NIGHT, 11);
    a.dot(256, 404, 206, 42, NIGHT.shade, 0.55);
    // The dome with its rim.
    const dome = 'M74 384C74 250 152 170 256 170C360 170 438 250 438 384C438 392 446 392 446 402C446 436 66 436 66 402C66 392 74 392 74 384Z';
    mass(a, dome, GOLD, 17, () => {
      a.line('M66 388C96 416 416 416 446 388', GOLD.deep, 7, 0.75);
      a.line('M66 396C96 424 416 424 446 396', '#FFFFFF', 5, 0.5);
      // Metal mirrors the room: a bright band and a warm glow from below.
      a.flat('M344 200C404 238 426 304 423 366C422 382 410 382 409 366C406 304 386 246 336 210C326 202 334 194 344 200Z', '#FFFFFF', 0.42);
      a.dot(232, 394, 150, 40, glow(a, '#FFF1BE', 0.75));
    });
    a.shine(150, 262, 17, 56, 30, 0.85);
    a.shine(116, 340, 8, 17, 12, 0.6);
    // The button.
    mass(a, 'M226 180C226 162 238 158 240 146L240 112L272 112L272 146C274 158 286 162 286 180C286 190 226 190 226 180Z', STEEL, 6);
    mass(a, 'M196 94C196 66 222 50 256 50C290 50 316 66 316 94C316 122 196 122 196 94Z', coral, 9);
    a.shine(232, 72, 16, 7, -16, 0.8);
  }),
];
