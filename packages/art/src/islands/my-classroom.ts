import { mix, polygon, roundRect, type Art, type Paint, type Ramp } from '../kit.ts';
import { flower, grass, roundTree } from '../scenery.ts';
import { islandBase, shoreRock } from './base.ts';
import { arch, archWindow, flagPole, shrub, zeroWindow, type IslandDrawing } from './details.ts';
import { extrude, floor, frame, onGround, poly, rampFor, ribbon, slab, thickness, tile, type Pt } from './diorama.ts';

const LAWN: Ramp = { light: '#D0F090', base: '#86D368', deep: '#46B262', shade: '#1B7256' };
const TURF: Ramp = { light: '#96E07A', base: '#52BF5C', deep: '#2A985C', shade: '#17664F' };
const TIMBER: Ramp = { light: '#FFDDAE', base: '#E3A566', deep: '#BA7646', shade: '#84502F' };
const ROOF: Ramp = { light: '#FFB3A9', base: '#F4585F', deep: '#C93A55', shade: '#8E1F4C' };
const WALL: Ramp = { light: '#FFFFFF', base: '#FFF0D6', deep: '#F6D2A0', shade: '#D9A673' };

/** A closed book lying on the ground: two covers with paper between them. */
function book(a: Art, x: number, y: number, w: number, d: number, h: number, turn: number, paint: Paint) {
  const p = rampFor(paint);
  slab(a, tile(x, y, w, d, turn, 0.07), 4, paint);
  a.group(`translate(0 ${-h + 4})`, () => thickness(a, tile(x, y, w * 0.95, d * 0.92, turn, 0.04), [0, h - 8], 'cream'));
  const paper = poly(onGround([[-w * 0.475, d * 0.46], [w * 0.475, d * 0.46]], x, y, turn).flatMap(([px, py], i): Pt[] => (i ? [[px, py - 4], [px, py - h + 4]] : [[px, py - h + 4], [px, py - 4]])));
  a.flat(paper, a.linear([[0, '#FFFFFF'], [1, '#F6D9AE']], 0));
  a.clip(paper, () => { for (let i = 1; i < 4; i++) { const [l, r] = onGround([[-w / 2, d * 0.46], [w / 2, d * 0.46]], x, y, turn); const down = 4 + ((h - 8) * i) / 4; a.line(`M${l[0]} ${l[1] - down}L${r[0]} ${r[1] - down}`, '#D9AE7C', 1.3, 0.7); } });
  a.group(`translate(0 ${-h + 4})`, () => {
    slab(a, tile(x, y, w, d, turn, 0.07), 4, paint, { top: { light: mix(p.light, '#FFFFFF', 0.2), base: mix(p.base, p.light, 0.25), deep: p.base, shade: p.deep } });
  });
}

function bench(a: Art, x: number, y: number) {
  const fr = frame(x, y, 8);
  a.group(fr.transform, () => {
    for (const px of [8, 62]) extrude(a, roundRect(px, -20, 8, 20, 3), fr.back(22), 'bark', { shade: 0.1 });
    for (const [vy, h] of [[-46, 9], [-34, 9]] as const) a.group(`translate(${fr.back(24).join(' ')})`, () => extrude(a, roundRect(-2, vy, 82, h, 4), fr.back(4), 'wood', { shade: 0.1 }));
    extrude(a, roundRect(-2, -25, 82, 8, 4), fr.back(24), 'wood', { shade: 0.1 });
  });
}

export const myClassroom: IslandDrawing = {
  draw(a) {
    const path: Pt[] = [[300, 440], [306, 462], [292, 498]];
    islandBase(a, {
      top: LAWN,
      side: TIMBER,
      lip: TURF,
      seed: 3.9,
      drip: [15, 32],
      scallops: 12,
      shadowColor: '#0B4A3A',
      shadows: [[128, 372, 38, 0.28], [512, 424, 64, 0.3], [306, 404, 176, 0.32], [292, 440, 82, 0.34], [478, 456, 46, 0.3]],
      onTop: () => floor(a, ribbon(path, [84, 92, 118]), { light: '#FFF4D8', base: '#FFE0A6', deep: '#EDB96E', shade: '#C98A4B' }),
    });

    a.shadow(100, 409, 15, 5, 0.3, '#0B4A3A');
    a.pill(87, 402, 18, 9, 'metal', { r: 4.5, gloss: false });
    flagPole(a, 96, 406, 230);
    roundTree(a, 128, 372, 0.58, { paint: 'forest', ground: false });

    /* The school house. */
    const school = frame(170, 398, 12);
    a.group(school.transform, () => {
      extrude(a, polygon([[0, 0], [0, -112], [122, -204], [244, -112], [244, 0]], 0.04), school.back(140), WALL, { shade: 0.03 });
      a.flat('M0 -16H244V0H0Z', '#F0A58F', 0.75);
      const roof = polygon([[-20, -98], [122, -218], [264, -98], [252, -82], [122, -190], [-8, -82]], 0.16);
      extrude(a, roof, school.back(152), ROOF, { shade: 0.045, bevel: 4 });
      /* Clock in the gable. */
      zeroWindow(a, 122, -134, 23, { frame: 'yellow', light: false, rim: 7 });
      a.dot(122, -134, 23, 23, a.radial([[0, '#FFFFFF'], [1, '#EAF3FF']]));
      for (let i = 0; i < 4; i++) a.dot(122 + Math.cos((i * Math.PI) / 2) * 17, -134 + Math.sin((i * Math.PI) / 2) * 17, 2.2, 2.2, '#8593C4');
      a.line('M122 -134V-146M122 -134L131 -130', '#1E2A5A', 3.6);
      /* Windows and the double door. */
      for (const x of [42, 202]) archWindow(a, x, -32, 40, 50, { frame: 'coral', rim: 5.5, light: false });
      a.solid(arch(122, 0, 78, 92), 'coral', { shade: 0.05 });
      a.solid(arch(122, 0, 64, 84), 'wood', { shade: 0.06, inside: () => { a.line('M122 0V-90', '#8E5A34', 3, 0.8); a.dot(106, -52, 9, 13, '#FFDD72'); a.dot(138, -52, 9, 13, '#FFDD72'); } });
      a.ball(115, -28, 3.4, 3.4, 'yellow', { gloss: false });
      a.ball(129, -28, 3.4, 3.4, 'yellow', { gloss: false });
    });

    /* The bell tower sits on the ridge. */
    const [bx, by] = [308, 202];
    const bell = frame(bx - 36, by, 12);
    a.group(bell.transform, () => {
      extrude(a, polygon([[-3, 12], [-3, -70], [75, -70], [75, 12], [36, -22]], 0.05), bell.back(64), WALL, { shade: 0.04 });
      a.flat(arch(36, -12, 44, 50), '#8E1F4C', 0.9);
      a.line('M14 -13V-40A22 22 0 0 1 58 -40V-13', '#F6D2A0', 4);
      extrude(a, polygon([[-16, -64], [36, -122], [88, -64], [82, -58], [-10, -58]], 0.14), bell.back(74), ROOF, { shade: 0.05, bevel: 3 });
    });

    /* Three books are the steps. */
    book(a, 292, 440, 142, 74, 14, 9, 'turquoise');
    book(a, 293, 425, 118, 58, 13, 5, 'yellow');
    book(a, 291, 411, 98, 44, 12, 9, 'purple');

    /* A tree with a bench in its shade. */
    roundTree(a, 512, 424, 1.02, { fruit: 'coral', ground: false });
    bench(a, 440, 452);
    shrub(a, 186, 430, 0.5, 'leaf', 'yellow');
    flower(a, 148, 454, 0.5, { paint: 'coral' });
    flower(a, 172, 464, 0.42, { paint: 'yellow', center: 'orange' });
    flower(a, 544, 440, 0.42, { paint: 'pink' });
    grass(a, 408, 472, 0.42);
    grass(a, 116, 440, 0.4);
    shoreRock(a, 92, 512, 0.84);
    shoreRock(a, 546, 514, 0.88);
    shoreRock(a, 516, 530, 0.5);
  },
  parts: [
    {
      box: [92, 174, 92, 60],
      motion: 'sway',
      pivot: [96, 204],
      draw: (a) => {
        a.solid('M97 182C114 172 128 190 146 184C160 180 170 182 178 186V224C168 220 158 218 146 222C128 228 114 212 97 220Z', 'yellow', {
          shade: 0.05,
          inside: () => {
            a.flat('M118 170C130 184 126 204 120 232H138C146 206 146 190 136 170Z', '#F08C1A', 0.32);
            a.ring(150, 202, 10, 12.5, 6, 'coral');
            a.pill(125, 191, 7, 24, 'coral', { gloss: false });
          },
        });
      },
    },
    { box: [286, 144, 48, 46], motion: 'sway', pivot: [310, 148], draw: (a) => { a.solid('M296 180C301 176 299 160 303 155C306 150 314 150 317 155C321 160 319 176 324 180Q310 186 296 180Z', 'yellow', { shade: 0.12 }); a.ball(310, 184, 4.4, 4.4, 'orange', { gloss: false }); a.shine(304, 162, 1.8, 5, 8, 0.8); } },
  ],
};
