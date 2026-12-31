// Three wide landscapes to look at from far and from near. Everything in them is worth a closer look.
import { blob, draw, ellipse, polygon, RAMPS, roundRect, scenery, star, type Art, type Paint } from '@zero1/art';
import { WORLD } from './camera.ts';


export interface Landscape {
  svg: string;
  /** Good places to hide: where the feet of a small thing stand. */
  spots: [number, number][];
}

/* ---------- Things that stand around. (x, y) are their feet. ---------- */

function house(a: Art, x: number, y: number, s: number, wall: Paint, roof: Paint, snow = false) {
  a.shadow(x + 8 * s, y, 92 * s, 15 * s, 0.24);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.pill(34, -176, 24, 60, 'coral', { r: 6, gloss: false });
    a.solid(roundRect(-70, -96, 140, 98, 14), wall, { shade: 0.05 });
    a.solid(polygon([[-92, -84], [0, -170], [92, -84]], 0.16), roof, { shade: 0.08 });
    if (snow) a.solid(polygon([[-92, -90], [0, -178], [92, -90], [60, -98], [30, -108], [0, -126], [-34, -104]], 0.2), 'snow', { shade: 0.05 });
    a.solid('M-18 2V-42C-18 -66 18 -66 18 -42V2Z', 'wood', { shade: 0.08 });
    a.ball(10, -24, 3, 3, 'yellow', { gloss: false });
    for (const wx of [-46, 46]) {
      a.flat(ellipse(wx, -50, 16, 16), '#FFFFFF');
      a.flat(ellipse(wx, -50, 12, 12), '#FFE08A');
      a.line(`M${wx} -62V-38M${wx - 12} -50H${wx + 12}`, '#FFFFFF', 3);
    }
    a.flat(ellipse(0, -108, 13, 13), '#FFFFFF');
    a.flat(ellipse(0, -108, 9, 9), '#93B8FF');
  });
}

function balloon(a: Art, x: number, y: number, s: number, paint: Paint, stripe: string) {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.line('M-34 -78L-15 -34M34 -78L15 -34', RAMPS.bark.base, 3);
    a.solid('M0 -240C70 -240 92 -186 84 -146C78 -112 44 -88 28 -70H-28C-44 -88 -78 -112 -84 -146C-92 -186 -70 -240 0 -240Z', paint, {
      shade: 0.07,
      inside: () => {
        a.flat('M-20 -244C-52 -200 -46 -110 -18 -66H18C46 -110 52 -200 20 -244Z', stripe, 0.95);
        a.flat('M-6 -244C-14 -200 -12 -110 -5 -66H5C12 -110 14 -200 6 -244Z', RAMPS[paint as 'coral'].base, 0.9);
      },
    });
    a.shine(-36, -200, 16, 8, -40, 0.7);
    a.solid(roundRect(-21, -38, 42, 34, 9), 'wood', { shade: 0.09 });
    a.line('M-20 -26H20M-20 -16H20', RAMPS.wood.deep, 2.5, 0.7);
  });
}

function sailboat(a: Art, x: number, y: number, s: number, hull: Paint, sail: Paint) {
  a.dot(x, y + 3 * s, 66 * s, 8 * s, '#0B6470', 0.25);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.pill(-3, -140, 7, 118, 'bark', { gloss: false });
    a.solid(polygon([[8, -136], [66, -36], [8, -36]], 0.14), sail, { shade: 0.06 });
    a.solid(polygon([[-8, -118], [-8, -36], [-48, -36]], 0.14), 'snow', { shade: 0.06 });
    a.solid('M-66 -28H72C66 2 48 10 26 10H-26C-50 10 -62 -2 -66 -28Z', hull, { shade: 0.1 });
    for (const px of [-28, 2, 32]) a.dot(px, -10, 6, 6, '#FFFFFF', 0.95);
    a.flat('M1 -156L26 -148L1 -140Z', RAMPS.coral.base);
  });
}

function lighthouse(a: Art, x: number, y: number, s: number) {
  a.shadow(x + 8 * s, y, 60 * s, 12 * s, 0.24);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.dot(0, -214, 74, 74, a.radial([[0, '#FFF3B0', 0.8], [1, '#FFE08A', 0]]));
    a.solid('M-40 2L-26 -180H26L40 2Z', 'snow', { shade: 0.09, inside: () => { for (const top of [-150, -90, -30]) a.flat(`M-60 ${top}H60V${top + 30}H-60Z`, RAMPS.coral.base, 0.95); } });
    a.pill(-36, -192, 72, 14, 'ink', { gloss: false });
    a.solid(roundRect(-20, -230, 40, 40, 10), 'yellow', { shade: 0.06 });
    a.solid('M-30 -226C-24 -252 24 -252 30 -226Z', 'coral');
    a.ball(0, -250, 6, 6, 'yellow');
    a.solid('M-12 2V-24C-12 -40 12 -40 12 -24V2Z', 'bark');
  });
}

function windmill(a: Art, x: number, y: number, s: number) {
  a.shadow(x + 8 * s, y, 58 * s, 12 * s, 0.24);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.solid('M-44 2L-28 -126H28L44 2Z', 'cream', { shade: 0.08 });
    a.solid('M-38 -120C-34 -170 34 -170 38 -120Z', 'purple');
    a.solid('M-13 2V-26C-13 -44 13 -44 13 -26V2Z', 'bark');
    a.flat(ellipse(0, -72, 11, 11), '#93B8FF');
    for (const turn of [20, 110, 200, 290]) a.group(`translate(0 -126) rotate(${turn})`, () => { a.pill(-3, -92, 6, 92, 'bark', { gloss: false }); a.solid(roundRect(3, -90, 22, 64, 7), 'snow', { shade: 0.08 }); });
    a.ball(0, -126, 9, 9, 'yellow');
  });
}

function parasol(a: Art, x: number, y: number, s: number) {
  a.shadow(x + 18 * s, y, 70 * s, 12 * s, 0.22);
  a.group(`translate(${x} ${y}) scale(${s}) rotate(8)`, () => {
    a.pill(-4, -128, 8, 130, 'cream', { gloss: false });
    a.solid('M-86 -96C-80 -160 80 -160 86 -96C66 -108 48 -108 30 -96C12 -108 -12 -108 -30 -96C-48 -108 -66 -108 -86 -96Z', 'coral', { shade: 0.07, inside: () => { a.flat('M-30 -90C-28 -130 -12 -146 0 -150C12 -146 28 -130 30 -90Z', '#FFFFFF', 0.95); } });
    a.ball(0, -146, 6, 6, 'yellow');
  });
}

function snowman(a: Art, x: number, y: number, s: number) {
  a.shadow(x + 6 * s, y, 50 * s, 10 * s, 0.22);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.ball(0, -34, 42, 38, 'snow', { gloss: false });
    a.ball(0, -90, 30, 28, 'snow', { gloss: false });
    a.eyes(0, -96, 20, 3.4);
    a.solid('M0 -90L26 -84L0 -80Z', 'orange');
    a.pill(-27, -72, 54, 12, 'coral');
    a.pill(10, -68, 12, 34, 'coral', { gloss: false });
    a.pill(-28, -122, 56, 9, 'ink', { gloss: false });
    a.solid(roundRect(-18, -154, 36, 36, 7), 'ink');
    for (const by of [-46, -30, -14]) a.dot(0, by, 3.4, 3.4, RAMPS.ink.deep);
  });
}

/* ---------- The three landscapes ---------- */

const { bush, cloud, fence, flower, grass, ground, lamp, mushroom, palm, pine, rock, roundTree, sparkles, sun, tallTree, water } = scenery;

function meadow(): Landscape {
  const svg = draw('ptr-meadow', (a) => {
    const haze: [string, number] = ['#BFE6FF', 0.45];
    a.flat('M0 0H1600V900H0Z', a.linear([[0, '#58B7F5'], [0.6, '#CDEFFF'], [1, '#E9FAFF']]));
    sun(a, 1380, 130, 62);
    cloud(a, 330, 170, 1.05);
    cloud(a, 760, 110, 0.7);
    cloud(a, 1120, 240, 0.85, { flip: true });
    ground(a, [[0, 470], [220, 390], [470, 460], [760, 370], [1060, 450], [1330, 380], [1600, 450]], 900, 'turquoise', { haze: ['#CDEFFF', 0.62] });
    for (const [x, y] of [[150, 440], [560, 446], [700, 408], [1180, 436], [1460, 420]] as const) pine(a, x, y, 0.42, { haze });
    ground(a, [[0, 540], [280, 480], [600, 560], [930, 470], [1250, 545], [1600, 470]], 900, 'leaf', { haze: ['#D9F5FF', 0.28] });
    windmill(a, 960, 488, 0.82);
    house(a, 270, 508, 0.72, 'cream', 'coral');
    house(a, 420, 540, 0.58, 'yellow', 'blue');
    roundTree(a, 130, 540, 0.72, { fruit: 'coral' });
    tallTree(a, 1360, 530, 0.7);
    roundTree(a, 1480, 512, 0.6, { paint: 'lime' });
    balloon(a, 600, 330, 0.72, 'coral', RAMPS.yellow.light);
    balloon(a, 1210, 250, 0.46, 'purple', RAMPS.pink.light);
    // A river comes down from the hills.
    a.flat('M1130 520C1080 580 1190 610 1090 670C960 750 1080 800 960 900H1300C1330 810 1180 760 1250 680C1300 610 1150 590 1168 520Z', a.linear([[0, '#A7E9F5'], [1, '#2FAFDD']]));
    a.line('M1120 640q22 -7 44 0t44 0M1060 760q26 -8 52 0t52 0M1090 850q26 -8 52 0t52 0', '#FFFFFF', 5, 0.6);
    ground(a, [[0, 660], [260, 610], [540, 690], [860, 650], [1010, 720], [985, 900]], 900, 'leaf');
    ground(a, [[1270, 900], [1290, 740], [1420, 660], [1600, 640]], 900, 'leaf');
    fence(a, 350, 672, 0.85, 7);
    roundTree(a, 640, 740, 1.15, { fruit: 'yellow' });
    tallTree(a, 90, 740, 1.15);
    bush(a, 220, 760, 0.95, { berries: 'coral' });
    bush(a, 1500, 760, 1.05, { paint: 'forest', berries: 'yellow' });
    house(a, 1430, 706, 0.95, 'snow', 'turquoise');
    mushroom(a, 470, 830, 0.95);
    mushroom(a, 545, 856, 0.6, { paint: 'orange' });
    rock(a, 880, 840, 0.9);
    rock(a, 1330, 850, 0.7);
    for (const [x, y, s, paint] of [[120, 850, 1, 'coral'], [180, 880, 0.8, 'purple'], [330, 860, 0.9, 'pink'], [720, 870, 1, 'coral'], [790, 800, 0.8, 'yellow'], [1420, 860, 1, 'purple'], [1550, 870, 0.9, 'coral'], [260, 820, 0.7, 'yellow']] as const) flower(a, x, y, s, { paint, center: paint === 'yellow' ? 'coral' : 'yellow' });
    for (const [x, y] of [[60, 800], [400, 780], [610, 820], [830, 880], [1370, 780], [1580, 800], [700, 700]] as const) grass(a, x, y, 0.9);
  }, WORLD.width, WORLD.height);
  return { svg, spots: [[330, 170], [600, 326], [1210, 248], [270, 393], [960, 340], [130, 455], [92, 590], [640, 600], [890, 800], [470, 748], [1430, 552], [1502, 676], [980, 700], [222, 684], [1334, 818], [350, 634]] };
}

function seaside(): Landscape {
  const svg = draw('ptr-seaside', (a) => {
    a.flat('M0 0H1600V480H0Z', a.linear([[0, '#4AAEF2'], [0.7, '#BDE8FF'], [1, '#FFF3D6']]));
    sun(a, 260, 140, 60);
    cloud(a, 560, 150, 0.95);
    cloud(a, 1020, 200, 0.75, { flip: true });
    cloud(a, 1400, 130, 1.1);
    water(a, 420, 900, 1600);
    const haze: [string, number] = ['#BDE8FF', 0.4];
    a.solid(blob([[560, 430], [620, 372], [720, 340], [830, 372], [900, 430], [730, 440]], 0.8), scenery.hazed('forest', haze), { shade: 0.05 });
    palm(a, 660, 372, 0.4, { haze });
    palm(a, 790, 368, 0.45, { haze, flip: true });
    // The island with the lighthouse.
    a.dot(1290, 572, 250, 34, '#0B6470', 0.22);
    a.solid(blob([[1060, 560], [1120, 500], [1260, 470], [1420, 480], [1520, 540], [1500, 580], [1290, 594], [1090, 588]], 0.8), 'sand', { shade: 0.08 });
    a.solid(blob([[1120, 512], [1200, 462], [1320, 440], [1440, 474], [1480, 520], [1300, 530]], 0.8), 'leaf', { shade: 0.06 });
    lighthouse(a, 1330, 480, 0.95);
    house(a, 1200, 512, 0.5, 'snow', 'blue');
    palm(a, 1450, 520, 0.72);
    bush(a, 1262, 520, 0.42, { berries: 'coral' });
    sailboat(a, 300, 500, 0.7, 'blue', 'yellow');
    sailboat(a, 960, 560, 1, 'coral', 'turquoise');
    sailboat(a, 520, 470, 0.4, 'purple', 'orange');
    // A little island all alone.
    a.dot(620, 666, 110, 17, '#0B6470', 0.24);
    a.solid(blob([[530, 660], [570, 626], [640, 616], [700, 640], [716, 664], [620, 676]], 0.8), 'sand', { shade: 0.1 });
    palm(a, 620, 636, 0.66);
    rock(a, 676, 652, 0.34);
    // The beach.
    a.flat('M0 742C220 672 420 742 700 792S1250 800 1600 716V900H0Z', '#FFFFFF', 0.75);
    a.flat('M0 760C220 690 420 760 700 810S1250 818 1600 734V900H0Z', a.linear([[0, '#FFF0C8'], [1, '#F3C77F']]));
    palm(a, 110, 800, 1.25);
    parasol(a, 380, 832, 1.05);
    a.solid(roundRect(410, 830, 130, 26, 12), 'blue', { shade: 0.12 });
    // A castle of sand.
    a.shadow(930, 876, 110, 16, 0.24);
    a.solid(roundRect(846, 812, 170, 64, 10), 'sand', { shade: 0.08 });
    for (const x of [852, 962]) { a.solid(roundRect(x, 772, 48, 100, 8), 'sand', { shade: 0.09 }); a.solid(polygon([[x - 6, 776], [x + 24, 730], [x + 54, 776]], 0.14), 'coral'); }
    a.solid('M914 876V846C914 826 948 826 948 846V876Z', 'bark');
    a.line('M876 732V704', RAMPS.bark.base, 4);
    a.flat('M878 704L904 712L878 720Z', RAMPS.purple.base);
    rock(a, 1260, 840, 1.1);
    rock(a, 1350, 862, 0.7);
    bush(a, 1530, 800, 1);
    for (const [x, y, paint] of [[250, 868, 'coral'], [640, 868, 'orange'], [1130, 868, 'pink'], [1440, 870, 'yellow']] as const) a.solid(star(x, y, 19, 10), paint, { shade: 0.12 });
    a.ball(728, 846, 25, 25, 'turquoise', { inside: () => { a.flat('M728 846L704 820H750Z', '#FFFFFF', 0.9); a.flat('M728 846L752 874H704Z', '#FFFFFF', 0.9); } });
  }, WORLD.width, WORLD.height);
  return { svg, spots: [[560, 62], [1402, 84], [662, 366], [300, 408], [962, 420], [1330, 232], [1200, 432], [1262, 480], [622, 520], [112, 584], [384, 680], [932, 812], [1262, 786], [1532, 716], [1450, 514], [1350, 828]] };
}

function winter(): Landscape {
  const svg = draw('ptr-winter', (a) => {
    a.flat('M0 0H1600V900H0Z', a.linear([[0, '#6C6BE0'], [0.45, '#B9B2FA'], [0.75, '#FFD9E6'], [1, '#FFF1E6']]));
    sparkles(a, [[120, 90, 5], [260, 180, 3], [420, 70, 4], [610, 160, 3], [820, 60, 6], [980, 170, 3], [1130, 90, 4], [1500, 220, 5], [1560, 70, 3], [340, 250, 3], [720, 240, 4]]);
    a.dot(1340, 150, 130, 130, a.radial([[0, '#FFFFFF', 0.7], [1, '#FFFFFF', 0]]));
    a.ball(1340, 150, 62, 62, { light: '#FFFFFF', base: '#FFF6D6', deep: '#F2DDA6', shade: '#D9BE7C' }, { gloss: false, inside: () => { a.dot(1318, 132, 13, 12, '#EBD59C', 0.7); a.dot(1364, 170, 9, 8, '#EBD59C', 0.7); a.dot(1356, 122, 6, 6, '#EBD59C', 0.7); } });
    for (const [x, peak, w] of [[260, 270, 330], [640, 220, 400], [1060, 290, 340], [1450, 300, 330]] as const) {
      a.solid(polygon([[x - w, 600], [x, peak], [x + w, 600]], 0.08), { light: '#C9C6FA', base: '#A7A5EE', deep: '#8482DB', shade: '#6C6BE0' }, { shade: 0.03 });
      a.solid(polygon([[x - w * 0.27, peak + (600 - peak) * 0.27], [x, peak], [x + w * 0.27, peak + (600 - peak) * 0.27], [x + w * 0.1, peak + (600 - peak) * 0.21], [x - w * 0.02, peak + (600 - peak) * 0.32], [x - w * 0.12, peak + (600 - peak) * 0.2]], 0.12), 'snow', { shade: 0.03 });
    }
    ground(a, [[0, 520], [260, 470], [560, 540], [900, 470], [1240, 540], [1600, 460]], 900, { light: '#FFFFFF', base: '#DDE4FF', deep: '#BCC8F5', shade: '#A9B7E2' });
    for (const [x, y, s] of [[60, 530, 0.7], [170, 510, 0.55], [700, 530, 0.55], [1000, 496, 0.62], [1520, 500, 0.7], [1410, 520, 0.5]] as const) pine(a, x, y, s, { snow: true });
    house(a, 390, 540, 0.78, 'coral', 'bark', true);
    house(a, 860, 512, 0.62, 'yellow', 'purple', true);
    house(a, 1230, 560, 0.84, 'turquoise', 'bark', true);
    ground(a, [[0, 660], [300, 610], [640, 690], [1000, 640], [1320, 690], [1600, 630]], 900, { light: '#FFFFFF', base: '#F1F5FF', deep: '#CBD6F7', shade: '#A9B7E2' });
    // A frozen pond, and a hole for fishing.
    a.dot(760, 780, 235, 62, '#A9B7E2');
    a.dot(756, 774, 228, 57, a.linear([[0, '#D7F3FF'], [1, '#8FD3F5']]));
    a.line('M610 770q60 -22 120 -14M720 802q70 10 140 -12', '#FFFFFF', 6, 0.8);
    a.dot(850, 776, 32, 11, '#2F7DCB');
    a.dot(850, 779, 28, 8, '#1B46B8');
    pine(a, 120, 760, 1.25, { snow: true });
    pine(a, 250, 720, 0.85, { snow: true });
    pine(a, 1500, 760, 1.2, { snow: true });
    pine(a, 1100, 716, 0.75, { snow: true });
    snowman(a, 450, 800, 1.05);
    lamp(a, 590, 712, 0.95);
    lamp(a, 1010, 716, 0.95);
    fence(a, 1330, 740, 0.85, 6);
    rock(a, 1190, 850, 0.95, { paint: 'snow' });
    // A sledge.
    a.shadow(300, 868, 90, 11, 0.24);
    a.tube('M218 862H370C396 862 398 832 380 830', 8, 'coral', { gloss: false });
    a.pill(228, 832, 134, 14, 'wood', { r: 7 });
    a.line('M250 846V860M340 846V860', RAMPS.bark.base, 6);
    bush(a, 1370, 868, 0.72, { paint: 'snow', berries: 'coral' });
    bush(a, 60, 868, 0.8, { paint: 'snow', berries: 'coral' });
  }, WORLD.width, WORLD.height);
  return { svg, spots: [[640, 226], [262, 274], [392, 404], [862, 404], [1232, 412], [592, 556], [1012, 560], [450, 640], [850, 778], [296, 830], [1190, 810], [1334, 692], [1500, 508], [122, 496], [700, 420], [1372, 812]] };
}

const MAKERS = [meadow, seaside, winter];
const made = new Map<number, Landscape>();
/** Drawn once, when somebody goes there. */
export function landscape(index: number): Landscape {
  const known = made.get(index);
  if (known) return known;
  const scene = MAKERS[index % MAKERS.length]();
  made.set(index, scene);
  return scene;
}
