/**
 * The land around the home screen, from far to near. Every layer is a drawing of its
 * own, so that the screen can place them for any shape of window and move them a little
 * against each other. The sun is upper left, as everywhere.
 */
import { mix, polygon, type Art } from '../kit.ts';
import { hazed, smoothLine } from '../scenery.ts';
import { bead, blooms, neat, specks, tufts, type Point } from './tools.ts';

interface Layer {
  width: number;
  height: number;
  draw(a: Art): void;
}

type Haze = [string, number];
type Stops = [number, string, number?][];

/** Ground from edge to edge. `ridge` is the skyline, `stops` run from the ridge to `bottom`. */
function land(a: Art, ridge: Point[], bottom: number, stops: Stops, rim: string, inside?: () => void): void {
  const line = neat(smoothLine(ridge));
  const d = `${line}L${ridge[ridge.length - 1][0]} ${bottom}L${ridge[0][0]} ${bottom}Z`;
  a.flat(d, a.linear(stops));
  a.clip(d, () => {
    inside?.();
    a.line(line, rim, 9, 0.75);
  });
}

/** A tree for the distance: a Zero on a One. (x, y) is its foot. */
function tree(a: Art, x: number, y: number, s: number, paint: 'leaf' | 'forest' | 'lime', haze: Haze = ['#CFEFF6', 0.12]): void {
  const crown = hazed(paint, haze);
  a.dot(x + 12 * s, y, 58 * s, 12 * s, '#17664F', 0.2);
  a.line(`M${x} ${y - 5 * s}V${y - 90 * s}`, hazed('bark', haze).base, 17 * s);
  bead(a, x, y - 128 * s, 60 * s, crown);
  a.dot(x - 22 * s, y - 156 * s, 15 * s, 7 * s, '#FFFFFF', 0.42, -36);
}

function fir(a: Art, x: number, y: number, s: number, haze: Haze = ['#CFEFF6', 0.16]): void {
  const r = hazed('forest', haze);
  a.dot(x + 10 * s, y, 46 * s, 10 * s, '#17664F', 0.2);
  a.line(`M${x} ${y - 4 * s}V${y - 40 * s}`, hazed('bark', haze).base, 15 * s);
  for (const [top, half, bottom] of [[-120, 56, -26], [-164, 44, -78], [-204, 31, -128]] as const) {
    const d = polygon([[x, y + top * s], [x + half * s, y + bottom * s], [x - half * s, y + bottom * s]], 0.26);
    a.flat(d, r.deep);
    a.group(`translate(${-4 * s} ${-3 * s})`, () => a.clip(d, () => a.flat(d, a.linear([[0, r.light], [0.5, r.base], [1, r.base]], 30))));
  }
}

/** A part of the ground with more or less light on it. */
function patch(a: Art, x: number, y: number, rx: number, ry: number, color: string, opacity: number): void {
  a.dot(x, y, rx, ry, a.radial([[0, color, opacity], [0.55, color, opacity * 0.6], [1, color, 0]]));
}

/* ---------- sky ---------- */

/** The sun itself. */
export const sun: Layer = {
  width: 140,
  height: 140,
  draw: (a) => {
    a.ball(70, 70, 62, 62, 'yellow', { gloss: false, shade: 0.05 });
    a.shine(48, 42, 16, 8, -34, 0.7);
  },
};

/** What shines around it. It has no sharp lines, so a few pixels are enough for it. */
export const sunlight: Layer = {
  width: 900,
  height: 900,
  draw: (a) => {
    a.dot(450, 450, 450, 450, a.radial([[0, '#FFF9DC', 0.95], [0.2, '#FFF3BE', 0.62], [0.5, '#FFF3C4', 0.22], [1, '#FFF6D0', 0]]));
    const ray = a.radial([[0, '#FFFFFF', 0.55], [1, '#FFFFFF', 0]], 0.5, 0.5, 0.5);
    a.group('translate(450 450)', () => {
      const d = [8, 41, 66, 104, 137, 171, 203, 236, 268, 301, 334].map((angle, i) => {
        const half = (i % 3 === 0 ? 5.5 : 3.4) * (Math.PI / 180);
        const middle = (angle * Math.PI) / 180;
        return `M0 0L${Math.round(Math.cos(middle - half) * 450)} ${Math.round(Math.sin(middle - half) * 450)}L${Math.round(Math.cos(middle + half) * 450)} ${Math.round(Math.sin(middle + half) * 450)}Z`;
      });
      a.flat(d.join(''), ray, 0.6);
    });
  },
};

const CLOUD = 'M-150 0C-196 0 -198 -56 -152 -58C-156 -98 -104 -116 -80 -90C-70 -146 14 -152 30 -100C58 -126 108 -106 102 -64C150 -72 172 0 118 0Z';

/** A cloud with many round heads and a flat base. */
export const cloud: Layer = {
  width: 360,
  height: 160,
  draw: (a) => {
    a.group('translate(196 150)', () => {
      const r = hazed('snow', ['#BFE4FA', 0.2]);
      const heads = a.radial([[0, '#FFFFFF', 0.95], [0.5, '#FFFFFF', 0.5], [1, '#FFFFFF', 0]], 0.44, 0.4, 0.56);
      a.solid(CLOUD, { ...r, light: '#FFFFFF' }, { shade: 0.12, light: [-0.5, -1.2], inside: () => {
        for (const [x, y, size] of [[-146, -20, 44], [72, -68, 46], [-112, -60, 48], [-22, -80, 62], [124, -22, 44]] as const) a.dot(x, y, size, size, heads);
      } });
    });
  },
};

/* ---------- sea ---------- */

const AIR: Haze = ['#BFE6F6', 0.46];

/** An island on the horizon. (0, 0) is the middle of its waterline. */
function isle(a: Art, x: number, y: number, s: number, w: number, paint: 'leaf' | 'sand' | 'purple' | 'forest', content: () => void): void {
  const r = hazed(paint, AIR);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.dot(0, 4, w * 1.16, 9, '#FFFFFF', 0.6);
    content();
    a.flat(`M${-w} 0C${-w * 0.9} -24 ${-w * 0.5} -34 0 -34S${w * 0.9} -24 ${w} 0Q0 12 ${-w} 0Z`, a.linear([[0, mix(r.light, r.base, 0.4)], [0.6, r.base], [1, r.deep]]));
    a.line(`M${-w * 0.86} -13C${-w * 0.6} -27 ${-w * 0.3} -31 0 -31`, '#FFFFFF', 4, 0.4);
  });
}

function tower(a: Art, x: number, w: number, h: number, wall: 'cream' | 'pink' | 'sky', roof: 'coral' | 'purple' | 'blue' | 'yellow'): void {
  a.flat(`M${x - w / 2} -20V${-h}H${x + w / 2}V-20Z`, a.linear([[0, hazed(wall, AIR).light], [1, hazed(wall, AIR).deep]], 0));
  a.flat(`M${x - w * 0.72} ${-h + 2}L${x} ${-h - w * 1.35}L${x + w * 0.72} ${-h + 2}Z`, a.linear([[0, hazed(roof, AIR).light], [0.6, hazed(roof, AIR).base], [1, hazed(roof, AIR).deep]], 0));
  a.dot(x, -h + w * 0.55, w * 0.15, w * 0.2, '#FFF3B0');
}

/** The sea with the worlds on the horizon, which is 150 below the top. The meadow covers what is further down than the picture. */
export const sea: Layer = {
  width: 1600,
  height: 340,
  draw: (a) => {
    /* A pale bank of clouds behind the islands. */
    for (const [x, s] of [[240, 0.8], [640, 0.62], [985, 0.74], [1380, 0.86]] as const) a.group(`translate(${x} 156) scale(${s})`, () => a.flat(CLOUD, a.linear([[0, '#FFFFFF', 0.85], [1, '#E6F7FC', 0.35]])));
    a.flat('M0 150H1600V430H0Z', a.linear([[0, '#C4F1F4'], [0.16, '#93E0EC'], [0.55, '#54C9DF'], [1, '#2FB2CF']]));
    a.line('M0 151H1600', '#FFFFFF', 3, 0.7);
    isle(a, 372, 156, 0.8, 96, 'forest', () => { for (const [x, y, r] of [[-40, -52, 27], [36, -48, 24], [0, -70, 34]] as const) bead(a, x, y, r, hazed('leaf', AIR)); });
    isle(a, 552, 158, 0.72, 104, 'sand', () => {
      a.flat('M-62 -20L-16 -112Q0 -126 16 -112L66 -20Z', a.linear([[0, '#D9D3F2'], [0.5, '#B3B4E4'], [1, '#9AA3DA']], 20));
      a.flat('M-24 -95L-16 -112Q0 -126 16 -112L27 -92L14 -98L4 -84L-8 -97Z', '#FFFFFF', 0.95);
    });
    isle(a, 704, 157, 0.86, 92, 'leaf', () => {
      tower(a, -44, 24, 62, 'sky', 'purple');
      tower(a, 42, 26, 72, 'pink', 'blue');
      tower(a, 0, 34, 98, 'cream', 'coral');
    });
    isle(a, 902, 157, 0.9, 88, 'leaf', () => {
      a.flat('M-8 -20V-70H8V-20Z', hazed('bark', AIR).base);
      for (const [x, y, r] of [[-32, -78, 28], [32, -76, 26], [0, -102, 34]] as const) bead(a, x, y, r, hazed(x ? 'forest' : 'leaf', AIR));
      bead(a, -9, -106, 6, hazed('coral', AIR));
      bead(a, 12, -94, 6, hazed('coral', AIR));
    });
    isle(a, 1054, 158, 0.72, 104, 'purple', () => {
      a.flat('M-58 -20A58 54 0 0 1 58 -20Z', a.linear([[0, '#F3FBFF'], [0.6, '#C3E4F8'], [1, '#A3C8EE']], 30));
      a.flat('M60 -24C52 -62 58 -96 72 -112C86 -96 92 -62 84 -24Z', a.linear([[0, '#FFFFFF'], [1, '#D3DCF4']], 0));
      a.flat('M62 -86C64 -98 68 -106 72 -112C76 -106 80 -98 82 -86Z', hazed('coral', AIR).base);
    });
    isle(a, 1236, 156, 0.84, 92, 'sand', () => { tower(a, 0, 30, 92, 'cream', 'coral'); a.flat('M-15 -50H15V-66H-15Z', hazed('coral', AIR).base); for (const x of [-46, 50]) bead(a, x, -44, 20, hazed('leaf', AIR)); });
    /* Light on the water. */
    const wave = (x: number, y: number, w: number) => `M${x} ${y}q${w / 4} ${-w * 0.1} ${w / 2} 0t${w / 2} 0`;
    a.line([[430, 196, 54], [660, 184, 40], [812, 206, 60], [980, 190, 46], [1130, 214, 60], [560, 226, 66], [330, 232, 60], [1290, 236, 70]].map(([x, y, w]) => wave(x, y, w)).join(''), '#FFFFFF', 4, 0.55);
    a.line([[700, 258, 84], [470, 284, 90], [930, 270, 86], [1140, 300, 96], [250, 300, 90]].map(([x, y, w]) => wave(x, y, w)).join(''), '#FFFFFF', 5, 0.45);
    specks(a, [[300, 186], [352, 178], [404, 214], [276, 212], [452, 178], [510, 200], [232, 192], [610, 200], [342, 262], [418, 250]], 6, '#FFFFFF', 0.85);
  },
};

/** A little sailing boat on its way between the worlds. */
export const boat: Layer = {
  width: 100,
  height: 100,
  draw: (a) => {
    a.dot(50, 94, 46, 6, '#FFFFFF', 0.7);
    a.line('M48 74V8', '#8C4E32', 4);
    a.solid('M44 10C24 28 14 48 12 66H44Z', 'snow', { shade: 0.08 });
    a.solid('M53 14C72 30 82 48 84 66H53Z', 'coral', { shade: 0.08 });
    a.solid('M6 72H94C90 88 80 96 66 96H32C18 96 10 88 6 72Z', 'yellow', { shade: 0.14 });
  },
};

/* ---------- land ---------- */

const GRASS: Stops = [[0, '#D2F2A2'], [0.3, '#A3E07B'], [0.75, '#74CB67'], [1, '#6CC963']];
const FAR_GRASS: Stops = [[0, '#D9F3C4'], [0.5, '#B0E3A4'], [1, '#9BDA97']];

/** The hill on the left. It falls towards the sea in the middle of the picture. */
export const hillLeft: Layer = {
  width: 760,
  height: 460,
  draw: (a) => {
    land(a, [[0, 96], [130, 62], [290, 70], [450, 128], [600, 204], [760, 292]], 460, FAR_GRASS, '#F2FBDD', () => { for (const [x, y, s] of [[380, 128, 0.42], [420, 140, 0.34], [474, 160, 0.38]] as const) tree(a, x, y, s, 'leaf', ['#DDF3EA', 0.42]); });
    tree(a, 352, 116, 0.4, 'forest', ['#DDF3EA', 0.42]);
    land(a, [[0, 168], [150, 132], [320, 158], [470, 226], [620, 280], [760, 306]], 460, GRASS, '#EEFBC6', () => {
      patch(a, 210, 206, 260, 60, '#EEFBC6', 0.75);
      patch(a, 520, 370, 240, 70, '#3FAE5C', 0.3);
    });
    tree(a, 398, 206, 0.62, 'leaf');
    fir(a, 446, 226, 0.52);
    tree(a, 488, 248, 0.46, 'lime');
    fir(a, 24, 178, 0.62);
    tufts(a, [[344, 214, 0.7], [546, 282, 0.7], [90, 196, 0.8]], '#3FAE5C', 0.8);
    specks(a, [[300, 206], [318, 222], [560, 304], [586, 296], [130, 196]], 9, '#FFFFFF', 0.95);
    specks(a, [[336, 236], [612, 312], [160, 210]], 9, '#FF9DB0', 0.95);
  },
};

/** The hill on the right. */
export const hillRight: Layer = {
  width: 760,
  height: 460,
  draw: (a) => {
    land(a, [[0, 298], [150, 212], [310, 136], [470, 84], [620, 78], [760, 104]], 460, FAR_GRASS, '#F2FBDD', () => { for (const [x, y, s] of [[292, 156, 0.36], [334, 142, 0.42]] as const) tree(a, x, y, s, 'leaf', ['#DDF3EA', 0.42]); });
    fir(a, 384, 124, 0.38, ['#DDF3EA', 0.42]);
    fir(a, 412, 116, 0.32, ['#DDF3EA', 0.42]);
    land(a, [[0, 312], [140, 286], [290, 232], [450, 170], [620, 142], [760, 160]], 460, GRASS, '#EEFBC6', () => {
      patch(a, 560, 214, 260, 60, '#EEFBC6', 0.75);
      patch(a, 230, 376, 240, 70, '#3FAE5C', 0.3);
    });
    fir(a, 262, 254, 0.5);
    tree(a, 312, 236, 0.58, 'leaf');
    tree(a, 366, 214, 0.44, 'forest');
    tree(a, 726, 170, 0.6, 'leaf');
    tufts(a, [[420, 206, 0.7], [208, 288, 0.7], [660, 190, 0.8]], '#3FAE5C', 0.8);
    specks(a, [[440, 220], [462, 208], [178, 306], [150, 298], [636, 176]], 9, '#FFFFFF', 0.95);
    specks(a, [[410, 236], [130, 316], [600, 190]], 9, '#FFD65C', 0.95);
  },
};

/** The path to the beach, with pebbles along its edges. */
function path(a: Art): void {
  a.flat('M772 14C776 60 716 96 668 166C622 236 566 340 528 480H1072C1034 340 984 240 934 166C888 98 822 64 830 14Z', a.linear([[0, '#EEFBC6', 0.9], [0.6, '#D9F5A4', 0.7], [1, '#8FD873', 0]]));
  a.flat('M779 14C784 64 728 100 684 168C638 240 586 340 552 480H1048C1014 340 966 242 918 168C876 102 814 66 822 14Z', a.linear([[0, '#FFF1CF'], [0.5, '#FFE3B0'], [0.8, '#F6D694', 0.85], [1, '#F6D694', 0]]));
  for (const [size, points] of [[8, [[790, 62], [806, 84], [760, 100], [838, 112]]], [13, [[716, 146], [872, 158], [700, 176], [902, 196]]], [18, [[654, 246], [946, 262], [928, 232], [634, 292]]], [24, [[602, 372], [1000, 384], [986, 344]]]] as [number, Point[]][]) {
    specks(a, points.map(([x, y]): Point => [x + 1, y + size * 0.16]), size, '#D9A858', 0.6);
    specks(a, points, size, '#FFF8E6', 0.95);
  }
}

/** The meadow in front. Its middle opens to the beach, and the path leads there. */
function drawMeadow(a: Art): void {
  const ridge: Point[] = [[0, 44], [220, 26], [470, 40], [650, 30], [800, 22], [950, 30], [1130, 42], [1380, 28], [1600, 46]];
  /* The beach: a rim of foam and warm sand behind the grass. */
  a.flat('M420 40C560 6 690 0 800 0S1040 6 1180 40Z', '#FFFFFF', 0.85);
  a.flat('M440 46C570 14 696 8 800 8S1030 14 1160 46Z', a.linear([[0, '#FFF1CF'], [1, '#FBDDA3']]));
  land(a, ridge, 480, [[0, '#BDEB8C'], [0.2, '#95DA75'], [0.6, '#6CC963'], [1, '#4BB35C']], '#EEFBC6', () => {
    patch(a, 330, 130, 380, 100, '#E4F9B4', 0.7);
    patch(a, 1270, 130, 380, 100, '#E4F9B4', 0.7);
    path(a);
  });
  tufts(a, [[590, 92, 0.8], [1010, 96, 0.8], [520, 200, 0.9], [1090, 210, 0.9]], '#3FAE5C', 0.8);
  specks(a, [[560, 104], [578, 118], [1040, 110], [1058, 96], [476, 176], [1130, 184]], 10, '#FFFFFF');
  specks(a, [[540, 124], [1026, 128], [1150, 170], [500, 158]], 10, '#FF9DB0');
}

/* In two pieces, which are drawn at the same time. They overlap a little. The lower one ends with a strip of nothing: a
   picture without see-through parts would become a JPEG, and browsers save those only when they have nothing else to do. */
const [CUT, OVERLAP, NOTHING] = [140, 4, 10];
export const meadowTop: Layer = { width: 1600, height: CUT, draw: drawMeadow };
export const meadow: Layer = { width: 1600, height: 480 - CUT + OVERLAP + NOTHING, draw: (a) => a.group(`translate(0 ${OVERLAP - CUT})`, () => drawMeadow(a)) };

/** Flowers at the lower edge, close to the eye. */
export const flowers: Layer = {
  width: 350,
  height: 180,
  draw: (a) => {
    tufts(a, [[44, 172, 2.2], [118, 156, 1.9], [230, 154, 2.1], [306, 172, 1.7]], '#2E9E5B');
    a.flat('M0 180C54 146 112 136 176 136S298 146 350 180Z', a.linear([[0, '#6CC963'], [1, '#45AC56']]));
    tufts(a, [[76, 178, 1.7], [176, 180, 1.9], [272, 180, 1.8]], '#4DBB5E');
    blooms(a, [[66, 176, 104], [252, 178, 88]], 1.16, '#FF8FBC');
    blooms(a, [[132, 178, 72], [310, 178, 58]], 1.04, '#FFFFFF');
    blooms(a, [[190, 178, 116], [22, 178, 56]], 1.08, '#B79BFF');
  },
};


