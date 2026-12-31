/**
 * The background of Game Garden: a sunny lawn for matches, seen from the edge of a giant board.
 * The pavilion and the playing pieces are those of the island on the map.
 */
import { background } from '../define.ts';
import { ellipse, mix, RAMPS, roundRect, type Ramp } from '../../../art/src/kit.ts';
import { football, draughts, goal, onePiece, pavilion, topiary, zeroPiece } from '../../../art/src/islands/game-garden.ts';
import { cloud, flower, grass, ground, roundTree, sun } from '../../../art/src/scenery.ts';

const LAWN: Ramp = { light: '#DDF59A', base: '#A6E067', deep: '#6FC656', shade: '#2E8F56' };
const HEDGE: Ramp = { light: '#A9E288', base: '#6CC76B', deep: '#3FA567', shade: '#1B7256' };
const MIST = '#D8F3EE';

/** Where all lines of the lawn and the board meet. */
const [VX, VY] = [800, 470];
/** The x at height `y` of a line that crosses the lower edge of the picture at `x`. */
const along = (x: number, y: number) => Math.round((VX + ((x - VX) * (y - VY)) / (900 - VY)) * 10) / 10;
/** A piece of the ground between two such lines. */
const field = (left: number, right: number, top: number, bottom: number) =>
  `M${along(left, top)} ${top}L${along(right, top)} ${top}L${along(right, bottom)} ${bottom}L${along(left, bottom)} ${bottom}Z`;

export default [
  background('bg-games', (a) => {
    a.flat('M0 0H1600V640H0Z', a.linear([[0, '#79CDF5'], [0.45, '#B5E7F6'], [0.78, '#FFF6D2'], [1, '#FFF1BE']]));
    sun(a, 1180, 128, 58);
    cloud(a, 470, 150, 0.95, { opacity: 0.95 });
    cloud(a, 930, 232, 0.5, { opacity: 0.8 });
    cloud(a, 1330, 262, 0.6, { opacity: 0.85 });

    /* Far hills and the trees behind the hedge. */
    ground(a, [[0, 452], [240, 408], [520, 470], [800, 440], [1120, 478], [1400, 414], [1600, 444]], 640, 'turquoise', { haze: [MIST, 0.72], rim: 6 });
    ground(a, [[0, 510], [300, 486], [620, 520], [960, 494], [1300, 522], [1600, 490]], 640, 'leaf', { haze: [MIST, 0.55], rim: 6 });
    for (const [x, s] of [[352, 0.74], [430, 0.56], [560, 0.46], [1050, 0.46], [1168, 0.62], [1262, 0.8]] as const) roundTree(a, x, 566, s, { ground: false, haze: [MIST, 0.5] });

    /* A clipped hedge of Zeros and Ones runs around the lawn. */
    const hedge = Array.from({ length: 23 }, (_, i) => (i % 2 ? ellipse(20 + i * 71, 556, 31, 31) : roundRect(-6 + i * 71, 536, 52, 74, 24))).join('');
    a.flat(hedge, mix(HEDGE.deep, MIST, 0.34));
    a.group('translate(-3 -4)', () => a.flat(hedge, a.linear([[0, mix(HEDGE.light, MIST, 0.3)], [1, mix(HEDGE.base, MIST, 0.25)]])));
    a.flat('M0 572H1600V620H0Z', mix(HEDGE.base, MIST, 0.18));

    /* The lawn, mown towards the hedge. */
    a.flat('M0 584Q800 570 1600 584V900H0Z', a.linear([[0, '#C8EE86'], [0.35, LAWN.base], [1, LAWN.deep]]));
    a.clip('M0 584Q800 570 1600 584V900H0Z', () => {
      for (let i = -9; i < 9; i += 2) a.flat(field(VX + i * 330, VX + (i + 1) * 330, 560, 900), '#6CC552', 0.2);
      a.dot(800, 650, 520, 70, a.radial([[0, '#FFFDE0', 0.5], [1, '#FFFDE0', 0]]));
      a.line('M0 596Q800 582 1600 596', '#FFFFFF', 4, 0.5);
      /* The lines of the pitch on the right. */
      a.line('M960 624L1330 684M1036 636L966 690L1192 727L1262 673', '#FFFFFF', 6, 0.75);
    });
    a.group('translate(1088 645) scale(1.65)', () => goal(a, 0, 0), 0.92);

    /* The edge of a giant board lies in front. */
    const rows = [772, 798, 834, 884, 952];
    a.flat('M0 754H1600V900H0Z', '#2E8F56', 0.24);
    a.flat('M0 748H1600V776H0Z', a.linear([[0, RAMPS.wood.light], [0.4, RAMPS.wood.base], [1, RAMPS.wood.deep]]));
    a.line('M0 751H1600', '#FFFFFF', 4, 0.6);
    a.flat('M0 772H1600V900H0Z', a.linear([[0, '#FFF9E8'], [1, '#FFEFCB']]));
    for (let row = 0; row < 4; row++)
      for (let i = -8 + (row % 2); i < 8; i += 2) a.flat(field(VX + i * 236, VX + (i + 1) * 236, rows[row], rows[row + 1]), a.linear([[0, '#A7DE7C'], [1, '#7CCB63']]));
    a.flat('M0 772H1600V784H0Z', a.linear([[0, '#8E5A34', 0.28], [1, '#8E5A34', 0]]));

    /* On the left the pavilion, on the right a hedge that is a Zero. */
    a.shadow(60, 742, 330, 26, 0.24, '#0B4A3A');
    a.group('translate(28 736) scale(2.15)', () => pavilion(a, 0, 0));
    a.shadow(1530, 752, 130, 20, 0.26, '#0B4A3A');
    topiary(a, 1520, 744, 2.55, 0);
    a.group('translate(1336 742) scale(1.5)', () => topiary(a, 0, 0, 1, 1));

    /* The pieces wait for their first move. */
    a.group('translate(212 856) scale(2.05)', () => zeroPiece(a, 0, 0));
    a.group('translate(1444 866) scale(2.15)', () => onePiece(a, 0, 0));
    a.group('translate(394 878) scale(1.75)', () => draughts(a, 0, 0, ['coral', 'yellow']));
    a.group('translate(1240 884) scale(1.6)', () => draughts(a, 0, 0, ['snow']));
    a.shadow(1066, 718, 38, 9, 0.4, '#0B4A3A');
    football(a, 1058, 692, 27);

    for (const [x, y, s, paint] of [[352, 744, 0.8, 'coral'], [388, 748, 0.62, 'yellow'], [1256, 746, 0.72, 'pink'], [1226, 748, 0.56, 'yellow']] as const) flower(a, x, y, s, { paint, center: paint === 'yellow' ? 'orange' : 'yellow' });
    for (const [x, y, s] of [[420, 748, 0.7], [560, 700, 0.5], [880, 726, 0.5], [1290, 748, 0.7], [700, 636, 0.36]] as const) grass(a, x, y, s, { paint: { light: '#A6E067', base: '#7CCB55', deep: '#58B552', shade: '#2E8F56' } });
  }),
];
