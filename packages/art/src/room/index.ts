import { draw, ellipse, RAMPS, type Art, type Ramp } from '../kit.ts';
import { cloud as cloudAt, ground, palm, pine as pineAt, roundTree, sparkles, sun as sunAt, tallTree } from '../scenery.ts';
import { bird, bubble, cloud, fish, leaf, lolly, moon, pine, planet, scatter, sparkle, starlet, sweet, tree, waves, type Spot } from './patterns.ts';

/** The empty room a child furnishes, 1600 by 900. */
export const ROOM = {
  width: 1600,
  height: 900,
  /** Fraction of the height where the wall meets the floor. */
  floor: 0.66,
} as const;

/** Wallpapers by the last part of their reward key: `wallpaper-stars` unlocks `stars`. `sky` is there from the start. */
export const WALLPAPERS = ['sky', 'stars', 'forest', 'sea', 'candy'] as const;
export type Wallpaper = (typeof WALLPAPERS)[number];

interface Look {
  /** Colours of the paper from top to bottom. */
  paper: string[];
  /** The print. It covers the wall down to `WALL` and stays pale, because furniture stands before it. */
  print(a: Art): void;
  /** What one sees through the window, around the middle of the glass. */
  view(a: Art): void;
  /** Light that falls into the room, and how strong it is. */
  light: string;
  shine: number;
  /** Colour of the shade in the corners, and how dark it is. */
  shade: string;
  dim: number;
  /** Boards from the wall to the front, and the gaps between them. */
  wood: string[];
  gap: string;
}

const HONEY = { wood: ['#F9DAAE', '#F2C590', '#E3A76C'], gap: '#B9743F' };

/** Where the wall ends and the floor begins. */
const WALL = Math.round(ROOM.height * ROOM.floor);
const SKIRTING = 46;
/** The window: a Zero that rests on a One. */
const GLASS = { x: 432, y: 236, r: 136 };

const LOOKS: Record<Wallpaper, Look> = {
  sky: {
    paper: ['#BFE3FF', '#D6EEFF', '#ECF7FF'],
    light: '#FFF6CC',
    shine: 1,
    shade: '#4F8BE0',
    dim: 0.24,
    ...HONEY,
    print(a) {
      const clouds: Spot[] = [];
      const birds: Spot[] = [];
      for (let row = 0; row < 4; row++)
        for (let i = 0; i < 6; i++) {
          const x = 20 + i * 320 + (row % 2) * 160;
          clouds.push({ x, y: 122 + row * 136, s: (row + i) % 2 ? 0.74 : 1, flip: i % 2 === 1 });
          if ((row * 2 + i) % 3 === 0) birds.push({ x: x + 160, y: 86 + row * 136 });
        }
      scatter(a, clouds, () => cloud(a, { base: '#FFFFFF', shade: '#D2EAFB' }));
      scatter(a, birds, () => bird(a, '#B4D6F2'));
    },
    view(a) {
      backdrop(a, ['#7CC6FF', '#C8ECFF', '#FFF1CF']);
      sunAt(a, -80, -58, 27);
      cloudAt(a, 70, -70, 0.4);
      ground(a, [[-160, 44], [-70, 18], [20, 42], [110, 22], [170, 34]], 160, 'leaf', { haze: ['#DDF6D8', 0.45] });
      balloon(a, -4, -22);
      ground(a, [[-160, 78], [-60, 66], [40, 88], [160, 62]], 160, 'leaf');
      roundTree(a, 86, 98, 0.62, { fruit: 'red' });
      roundTree(a, -92, 92, 0.46, { ground: false });
    },
  },
  stars: {
    paper: ['#4650A2', '#5A63B8', '#7B7DCE'],
    light: '#D5DEFF',
    shine: 0.62,
    shade: '#1B2068',
    dim: 0.36,
    wood: ['#D8A596', '#C08A8A', '#96647F'],
    gap: '#714567',
    print(a) {
      // Big stars, small stars, two moons and two planets, row by row. The window hides some of them.
      const rows = ['bssbsmsbs', 'sssbsbsp', 'bsbssbsbs', 'msspsbsb', 'sbsbssbsb'];
      const [big, small, dots, moons, planets]: Spot[][] = [[], [], [], [], []];
      rows.forEach((row, line) =>
        [...row].forEach((kind, i) => {
          const spot = { x: 26 + i * 200 + (line % 2) * 100, y: 66 + line * 108 + (i % 2) * 12 };
          const star = { ...spot, turn: ((line * 3 + i * 5) % 7) * 6 - 18, s: 0.82 + ((line + i) % 3) * 0.14 };
          if (kind === 'm') moons.push(spot);
          else if (kind === 'p') planets.push(spot);
          else (kind === 'b' ? big : small).push(star);
          dots.push({ x: spot.x + 98, y: spot.y + 34 });
        }),
      );
      scatter(a, big, () => starlet(a, '#989CE8', 28));
      scatter(a, small, () => sparkle(a, '#F4DD9C', 13));
      scatter(a, dots, () => a.dot(0, 0, 4, 4, '#9AA1EA'));
      scatter(a, moons, () => moon(a, { base: '#ABAEF2', shade: '#868BDC' }));
      scatter(a, planets, () => planet(a, { base: '#989CE8', shade: '#7A80D6' }, '#B9BCF6'));
    },
    view(a) {
      backdrop(a, ['#141C5C', '#34409A', '#7A6FD0']);
      sparkles(a, [[-84, -58, 8], [-34, -96, 4], [8, -52, 6], [-108, 0, 4], [104, 8, 6], [-52, -14, 4], [92, -98, 4], [22, -108, 4]], '#FFF1B8');
      a.dot(54, -46, 74, 74, a.radial([[0.3, '#FFF3C4', 0.5], [1, '#FFF3C4', 0]]));
      a.ball(54, -46, 36, 36, { light: '#FFFBE8', base: '#FFE9AE', deep: '#EDC477', shade: '#B98A4A' }, {
        inside: () => {
          a.dot(42, -38, 7, 6, '#F0CB80', 0.8);
          a.dot(66, -28, 5, 4, '#F0CB80', 0.8);
          a.dot(62, -60, 4.5, 4, '#F0CB80', 0.8);
        },
      });
      ground(a, [[-160, 46], [-80, 22], [10, 48], [90, 30], [170, 46]], 160, { light: '#6A74C8', base: '#4B55AE', deep: '#38418F', shade: '#262E6E' });
      const night: Ramp = { light: '#4C6FA8', base: '#2F4C8C', deep: '#22386F', shade: '#172654' };
      house(a, 24, 86);
      ground(a, [[-160, 74], [-60, 88], [40, 78], [160, 92]], 160, night, { rim: 0.2 });
      for (const [x, y, s] of [[-96, 88, 0.6], [-58, 98, 0.44], [106, 100, 0.66]] as const) pineAt(a, x, y, s, { paint: night, haze: ['#22386F', 0.4], ground: false });
    },
  },
  forest: {
    paper: ['#F6F8E4', '#EEF6D8', '#E4F1CB'],
    light: '#FFF3BE',
    shine: 0.95,
    shade: '#7BA24A',
    dim: 0.26,
    ...HONEY,
    print(a) {
      const bark = '#D3CDA2';
      const line = WALL - SKIRTING + 6;
      const far = { base: '#E2EFC8', shade: '#D9E9BC' };
      const middle = { base: '#D7E8BB', shade: '#CCE2AC' };
      const near = { base: '#C9E0AA', shade: '#BBD699' };
      scatter(a, [{ x: 180, y: line, s: 2.7 }, { x: 640, y: line, s: 3 }, { x: 1060, y: line, s: 2.6 }, { x: 1440, y: line, s: 3 }], () => tree(a, far, '#DDE6C2'));
      scatter(a, [{ x: 20, y: line, s: 2.5 }, { x: 400, y: line, s: 2.6 }, { x: 860, y: line, s: 2.7 }, { x: 1250, y: line, s: 2.5 }, { x: 1590, y: line, s: 2.6 }], () => pine(a, middle, '#D9DDB6'));
      scatter(a, [{ x: 250, y: line, s: 1.8 }, { x: 750, y: line, s: 1.9 }, { x: 1150, y: line, s: 1.8, flip: true }, { x: 1510, y: line, s: 1.7 }], () => tree(a, near, bark));
      scatter(a, [{ x: 110, y: line, s: 1.4 }, { x: 560, y: line, s: 1.6 }, { x: 980, y: line, s: 1.4 }, { x: 1350, y: line, s: 1.6 }], () => pine(a, near, bark));
      scatter(a, [{ x: 120, y: 74 }, { x: 236, y: 178, turn: 60 }, { x: 706, y: 86, turn: 30 }, { x: 812, y: 196, turn: -40 }, { x: 958, y: 72, turn: 80 }, { x: 1100, y: 152 }, { x: 1236, y: 66, turn: 40 }, { x: 1352, y: 176, turn: -30 }, { x: 1518, y: 92, turn: 20 }, { x: 640, y: 226, turn: 90 }], () => leaf(a, { base: '#D0E5AE', shade: '#B9D596' }));
    },
    view(a) {
      backdrop(a, ['#A9E4F2', '#E2F7DC', '#FFF6CF']);
      a.dot(-40, -40, 150, 150, a.radial([[0, '#FFFCE2', 0.95], [1, '#FFFCE2', 0]]));
      for (const [x, y, s] of [[-118, 70, 0.9], [-24, 62, 0.8], [66, 66, 0.95]] as const) pineAt(a, x, y, s, { haze: ['#DDF3D8', 0.62], ground: false });
      ground(a, [[-160, 66], [-50, 54], [60, 70], [160, 56]], 160, 'leaf', { haze: ['#E4F7D0', 0.3] });
      a.group('rotate(24)', () => {
        for (const [x, w] of [[-70, 26], [-24, 16], [14, 34]]) a.flat(`M${x} -190H${x + w}L${x + w * 2} 190H${x - w * 0.6}Z`, '#FFFBD8', 0.38);
      });
      tallTree(a, -84, 112, 0.96, { ground: false });
      roundTree(a, 86, 116, 0.98, { ground: false });
      ground(a, [[-160, 104], [-40, 94], [60, 108], [160, 92]], 160, 'forest');
      a.group('translate(-6 104) scale(.62)', () => {
        a.pill(-12, -40, 24, 44, 'cream', { r: 10, gloss: false });
        a.solid('M-40 -34C-44 -84 44 -84 40 -34C28 -26 -28 -26 -40 -34Z', 'coral');
        a.flat(ellipse(-16, -52, 7, 5.5) + ellipse(10, -60, 6, 5) + ellipse(22, -44, 5, 4), '#FFFFFF');
      });
    },
  },
  sea: {
    paper: ['#E3F7FB', '#CDEFF8', '#B5E4F2'],
    light: '#FFF6CC',
    shine: 0.95,
    shade: '#2F9BD8',
    dim: 0.17,
    ...HONEY,
    print(a) {
      const bands: [number, string][] = [[96, '#D7F2FA'], [194, '#CBEDF8'], [292, '#BFE8F5'], [390, '#B2E2F2'], [488, '#A5DBEE']];
      bands.forEach(([y, color], i) => {
        const edge = waves(1600, y, 200, 34, i % 2 ? 100 : 0);
        a.flat(`${edge}V${WALL}H-100Z`, color);
        a.line(edge, '#FFFFFF', 6, 0.6);
      });
      const eye = '#8DB9CE';
      scatter(a, [{ x: 150, y: 158 }, { x: 850, y: 156, flip: true }, { x: 1450, y: 256 }, { x: 700, y: 354 }, { x: 60, y: 450, flip: true }, { x: 1130, y: 452 }], () => fish(a, { base: '#FFD3C2', shade: '#F7BDA9' }, eye));
      scatter(a, [{ x: 1160, y: 160 }, { x: 160, y: 352, s: 0.9 }, { x: 1060, y: 256, s: 0.9, flip: true }, { x: 1350, y: 358, flip: true }, { x: 830, y: 452 }, { x: 330, y: 474, s: 0.8, flip: true }], () => fish(a, { base: '#FFEBBB', shade: '#F5D797' }, eye));
      scatter(a, [{ x: 80, y: 142 }, { x: 66, y: 120, s: 0.6 }, { x: 922, y: 138 }, { x: 938, y: 116, s: 0.6 }, { x: 1378, y: 240 }, { x: 1364, y: 218, s: 0.6 }, { x: 628, y: 338 }, { x: 614, y: 318, s: 0.6 }, { x: 1424, y: 342 }, { x: 1440, y: 322, s: 0.6 }, { x: 1056, y: 436 }, { x: 1042, y: 414, s: 0.6 }, { x: 394, y: 458, s: 0.8 }, { x: 1296, y: 122, s: 1.2 }, { x: 760, y: 258, s: 1.2 }, { x: 1240, y: 260, s: 0.8 }], () => bubble(a, '#FFFFFF', 10));
    },
    view(a) {
      backdrop(a, ['#6FC4FF', '#BDE8FF', '#FFF0D2']);
      sunAt(a, -66, -62, 24);
      cloudAt(a, 20, -78, 0.42);
      a.flat('M-150 20H150V150H-150Z', a.linear([[0, '#4CC3EE'], [1, '#1E86D8']]));
      a.line('M-126 40H-96M-6 34H26M8 58H52', '#FFFFFF', 4, 0.6);
      boat(a, -52, 62);
      a.solid('M8 150C16 104 60 70 160 72V160H8Z', { light: '#FFF6D2', base: '#FFE09A', deep: '#F2B75E', shade: '#C98A3E' }, { shade: 0.03 });
      palm(a, 74, 92, 0.66, { ground: false });
      a.line('M-140 92C-112 82 -84 102 -56 92S-14 86 6 100', '#FFFFFF', 5, 0.75);
      a.group('translate(-4 -28) scale(.8)', () => bird(a, '#FFFFFF'));
    },
  },
  candy: {
    paper: ['#FFF9F5', '#FFF6F2', '#FFF2EF'],
    light: '#FFF4CF',
    shine: 0.95,
    shade: '#E07AA6',
    dim: 0.24,
    ...HONEY,
    print(a) {
      for (let x = 0; x < 1600; x += 160) {
        a.flat(`M${x} 0H${x + 80}V${WALL}H${x}Z`, '#FFE9F0');
        a.line(`M${x + 80} 0V${WALL}M${x} 0V${WALL}`, '#FFD9E5', 4, 0.8);
      }
      // Lollipops on the pink stripes, sweets on the white ones, and only one colour that is not pink.
      const inks = [{ base: '#FFD0DD', shade: '#FFF3F7' }, { base: '#D3F0E8', shade: '#F4FDFA' }, { base: '#E3DAFC', shade: '#F8F4FF' }];
      const wraps = [{ base: '#FFEFC8', shade: '#FBE0A8' }, { base: '#D8ECFC', shade: '#BFDFF7' }, { base: '#FFDCD0', shade: '#FCC9BB' }];
      const spots = (k: number, x0: number, y0: number, turn = 0): Spot[] =>
        Array.from({ length: 20 }, (_, i) => ({ i, x: x0 + (i % 10) * 160, y: y0 + Math.floor(i / 10) * 248 + (i % 2) * 124 })).filter(({ i, x }) => (i + Math.floor(i / 10)) % 3 === k && x < 1620).map(({ i, x, y }) => ({ x, y, turn: turn && (i % 2 ? turn : -turn) }));
      inks.forEach((ink, k) => scatter(a, spots(k, 40, 84), () => lolly(a, ink, '#FFFFFF')));
      wraps.forEach((ink, k) => scatter(a, spots(k, 120, 210, 24).map((spot) => ({ ...spot, s: 0.76 })), () => sweet(a, ink)));
    },
    view(a) {
      backdrop(a, ['#FFB9D6', '#FFDCE9', '#FFF4D8']);
      const arcs = ['#FF8FB0', '#FFC46B', '#FFE98F', '#9BE3C4', '#A9C8FF'];
      arcs.forEach((color, i) => a.line(`M${-104 + i * 11} 70A${104 - i * 11} ${104 - i * 11} 0 0 1 ${104 - i * 11} 70`, color, 11, 0.85));
      cloudAt(a, -76, -62, 0.42, { paint: { light: '#FFFFFF', base: '#FFF0F6', deep: '#FFC9DD', shade: '#E89ABB' } });
      cloudAt(a, 84, -34, 0.36, { paint: { light: '#FFFFFF', base: '#FFF0F6', deep: '#FFC9DD', shade: '#E89ABB' } });
      ground(a, [[-160, 50], [-70, 26], [30, 54], [110, 34], [170, 44]], 160, { light: '#E8FFF6', base: '#B6F0DA', deep: '#7FD8BC', shade: '#4BA88E' });
      for (const [x, y, s, paint] of [[-76, 90, 0.8, 'coral'], [106, 104, 0.62, 'turquoise'], [62, 94, 0.94, 'purple']] as const) lollyTree(a, x, y, s, paint);
      ground(a, [[-160, 86], [-60, 76], [40, 94], [160, 78]], 160, { light: '#FFE3EE', base: '#FFB6D0', deep: '#F58DB2', shade: '#C25F8C' });
      lollyTree(a, -14, 116, 0.5, 'yellow');
    },
  },
};

/** The room with a wallpaper. An unknown one gives the sky. */
export function roomSvg(wallpaper: string): string {
  const key = WALLPAPERS.find((name) => name === wallpaper) ?? 'sky';
  const look = LOOKS[key];
  return draw(
    `room-${key}`,
    (a) => {
      const { width, height } = ROOM;
      /* The wall. */
      a.clip(`M0 0H${width}V${WALL}H0Z`, () => {
        const last = look.paper.length - 1;
        a.flat(`M0 0H${width}V${WALL}H0Z`, a.linear(look.paper.map((color, i): [number, string] => [i / last, color])));
        look.print(a);
      });
      wallLight(a, look);
      beam(a, look, 0, WALL - SKIRTING);
      window(a, look);
      skirting(a, look);
      floor(a, look);
      beam(a, look, WALL - SKIRTING, height);
    },
    ROOM.width,
    ROOM.height,
  );
}

/** Morning light on the wall around the window, and soft shade below the ceiling and in the far corner. */
function wallLight(a: Art, { light, shine, shade, dim }: Look) {
  const { x, y } = GLASS;
  const { width } = ROOM;
  a.flat(`M0 0H${width}V96H0Z`, a.linear([[0, shade, dim * 0.8], [1, shade, 0]]));
  a.flat(`M700 0H${width}V${WALL}H700Z`, a.radial([[0, shade, 0], [0.55, shade, 0], [1, shade, dim]], 0, 0.5, 1.05));
  a.dot(x, y + 20, 560, 420, a.radial([[0, light, 0.62 * shine], [0.45, light, 0.3 * shine], [1, light, 0]]));
}

/** Light that comes through the window and crosses the room. Only what lies between two heights is drawn. */
function beam(a: Art, { light, shine }: Look, top: number, bottom: number) {
  const { x, y } = GLASS;
  a.clip(`M0 ${top}H${ROOM.width}V${bottom}H0Z`, () => a.flat(`M${x - 104} ${y + 128}L${x + 112} ${y - 120}L1096 716L604 800Z`, a.linear([[0.1, light, 0.36 * shine], [0.9, light, 0]], 50)));
}

const FRAME: Ramp = { light: '#FFFFFF', base: '#FAF4F1', deep: '#CDBAD6', shade: '#A08CB4' };

function window(a: Art, look: Look) {
  const { x, y, r } = GLASS;
  /* The soft shadow of the frame on the wall. */
  a.dot(x + 18, y + 28, r + 70, r + 70, a.radial([[0.76, look.shade, look.dim * 0.95], [1, look.shade, 0]]));
  a.dot(x + 18, y + r + 58, r + 88, 38, a.radial([[0.4, look.shade, look.dim * 1.3], [1, look.shade, 0]]));
  a.clip(ellipse(x, y, r + 6, r + 6), () => {
    a.group(`translate(${x} ${y})`, () => look.view(a));
    /* The wall is thick, so the frame throws a shadow on the view. The glass shines. */
    a.raw(`<path d="${ellipse(x, y, r + 90, r + 90)}${ellipse(x + 9, y + 12, r + 2, r + 2)}" fill="${look.shade}" fill-rule="evenodd" opacity=".26"/>`);
    a.flat(`M${x - 128} ${y + 34}L${x - 10} ${y - 140}H${x + 34}L${x - 108} ${y + 72}Z`, '#FFFFFF', 0.2);
    a.flat(`M${x - 92} ${y + 104}L${x + 66} ${y - 128}H${x + 84}L${x - 78} ${y + 116}Z`, '#FFFFFF', 0.16);
  });
  a.raw(`<circle cx="${x}" cy="${y}" r="${r + 1}" fill="none" stroke="${a.linear([[0.1, '#C98548'], [0.45, '#F0BA72'], [0.9, '#FFE0AE']], 52)}" stroke-width="12"/>`);
  a.ring(x, y, r + 36, r + 36, 32, FRAME);
  a.pill(x - r - 54, y + r + 22, r * 2 + 108, 34, FRAME, { r: 17 });
}

function skirting(a: Art, { shade, dim }: Look) {
  const top = WALL - SKIRTING;
  const { width } = ROOM;
  a.flat(`M0 ${top - 12}H${width}V${top}H0Z`, a.linear([[0, shade, 0], [1, shade, 0.16]]));
  a.flat(`M0 ${top}H${width}V${WALL}H0Z`, a.linear([[0, '#FFFFFF'], [0.18, '#FFF9F2'], [0.24, '#F3E4DC'], [0.32, '#FFF6EE'], [0.86, '#FBEBDF'], [1, '#E4CDC2']]));
  /* Zeros and Ones, pressed into the wood. */
  const marks: Spot[] = Array.from({ length: 21 }, (_, i) => ({ x: 20 + i * 78, y: top + 30 }));
  scatter(a, marks.filter((_, i) => i % 2 === 0), () => a.raw('<ellipse rx="8" ry="6.5" fill="none" stroke="#EAD8CE" stroke-width="3.5"/>'));
  scatter(a, marks.filter((_, i) => i % 2 === 1), () => a.line('M-9 0H9', '#EAD8CE', 5));
  if (dim > 0.3) a.flat(`M0 ${top}H${width}V${WALL}H0Z`, '#5A55C8', 0.2);
}

/** Boards that run towards the back wall, with light from the window on them. */
function floor(a: Art, { light, shine, wood, gap }: Look) {
  const { width, height } = ROOM;
  const vanish = 372;
  const at = (x: number, y: number) => Math.round(800 + ((x - 800) * (y - vanish)) / (WALL - vanish));
  a.clip(`M0 ${WALL}H${width}V${height}H0Z`, () => {
    a.flat(`M0 ${WALL}H${width}V${height}H0Z`, a.linear([[0, wood[0]], [0.45, wood[1]], [1, wood[2]]]));
    const step = 74;
    const lines = Array.from({ length: 24 }, (_, i) => -52 + i * step);
    /* Every board has a tone of its own. */
    const tones: [string, number][] = [['#FFE9C8', 0.36], [gap, 0.12], ['#FFE0B4', 0.16], [gap, 0.05]];
    tones.forEach(([color, opacity], k) => {
      const boards = lines.filter((_, i) => [0, 3, 1, 2, 0, 1, 3, 0, 2, 1][i % 10] === k);
      a.flat(boards.map((x) => `M${at(x, WALL)} ${WALL}H${at(x + step, WALL)}L${at(x + step, height)} ${height}H${at(x, height)}Z`).join(''), color, opacity);
    });
    a.line(lines.map((x) => `M${at(x, WALL)} ${WALL}L${at(x, height)} ${height}`).join(''), gap, 3, 0.42);
    const joints = lines.map((x, i) => {
      const y = [640, 742, 838, 686, 792, 616, 868, 712][(i * 5) % 8];
      return `M${at(x, y)} ${y}H${at(x + step, y)}`;
    });
    a.line(joints.join(''), gap, 3, 0.42);
    /* A little grain along the boards. */
    const grain = lines.flatMap((x, i) => {
      const y = [706, 846, 640, 772, 866, 668, 806][(i * 3) % 7];
      return [[0.3, 0, 52], [0.4, 18, 40]].map(([part, down, long]) => `M${at(x + step * part, y + down)} ${y + down}L${at(x + step * part, y + down + long)} ${y + down + long}`);
    });
    a.line(grain.join(''), gap, 2.5, 0.2);
    /* Shade in the corners, and the round window as a pool of light. */
    a.flat(`M0 ${WALL}H${width}V${height}H0Z`, a.radial([[0, gap, 0], [0.5, gap, 0], [1, gap, 0.42]], 0.5, 0.2, 0.86));
    a.group('translate(850 742) skewX(30)', () => {
      a.dot(0, 0, 250, 92, a.radial([[0.4, light, 0.36 * shine], [1, light, 0]]));
      a.dot(0, 0, 184, 62, a.radial([[0, light, 0.85 * shine], [0.84, light, 0.66 * shine], [1, light, 0.2 * shine]]));
    });
    /* The skirting board throws a narrow shadow. */
    a.flat(`M0 ${WALL}H${width}V${WALL + 30}H0Z`, a.linear([[0, '#7E3F3A', 0.42], [0.24, '#7E3F3A', 0.18], [1, '#7E3F3A', 0]]));
  });
}

/* ---------- small things outside the window ---------- */

const backdrop = (a: Art, colors: [string, string, string]) => a.flat('M-160 -160H160V160H-160Z', a.linear([[0, colors[0]], [0.5, colors[1]], [0.78, colors[2]]]));

/** A balloon with a basket. */
function balloon(a: Art, x: number, y: number) {
  a.group(`translate(${x} ${y})`, () => {
    a.line('M-13 30L-6 46M13 30L6 46', '#8C5638', 2.5);
    a.solid('M0 -44C34 -44 40 -8 22 14L12 32H-12L-22 14C-40 -8 -34 -44 0 -44Z', 'coral', { inside: () => a.flat('M-9 -50C-20 -20 -16 10 -6 34H6C16 10 20 -20 9 -50Z', '#FFE08A', 0.95) });
    a.shine(-15, -24, 5, 9, 28, 0.6);
    a.pill(-8, 44, 16, 12, 'wood', { r: 4, gloss: false });
  });
}

/** A house with light in its window. */
function house(a: Art, x: number, y: number) {
  a.group(`translate(${x} ${y})`, () => {
    a.dot(0, -18, 46, 40, a.radial([[0, '#FFD980', 0.45], [1, '#FFD980', 0]]));
    a.solid('M-24 -36H24V6H-24Z', { light: '#8C8FE0', base: '#6A6DC8', deep: '#5052A6', shade: '#383B80' });
    a.solid('M-32 -34L0 -62L32 -34Z', { light: '#E98AAE', base: '#C2608F', deep: '#9A4478', shade: '#6E2D5E' });
    a.dot(0, -18, 9, 9, '#FFE9A0');
  });
}

/** A sailing boat. */
function boat(a: Art, x: number, y: number) {
  a.group(`translate(${x} ${y})`, () => {
    a.pill(-2.5, -62, 5, 62, 'wood', { gloss: false });
    a.solid('M6 -60C30 -44 38 -24 38 -10H6Z', 'snow');
    a.solid('M-6 -50C-22 -38 -28 -22 -28 -10H-6Z', 'yellow');
    a.solid('M-40 -4H44C40 14 32 22 20 22H-20C-32 22 -38 12 -40 -4Z', 'coral');
  });
}

/** A lollipop as big as a tree. */
function lollyTree(a: Art, x: number, y: number, s: number, paint: 'coral' | 'purple' | 'turquoise' | 'yellow') {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.pill(-6, -64, 12, 68, 'snow', { r: 6, gloss: false });
    a.ball(0, -92, 36, 36, paint, { inside: () => a.line('M2 -90C-8 -90 -10 -102 0 -106C16 -110 24 -96 18 -82C10 -66 -16 -66 -24 -84C-30 -102 -18 -122 0 -124', RAMPS[paint].light, 7) });
  });
}
