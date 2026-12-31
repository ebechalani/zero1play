// The parts of the crane that are drawn once and then moved about. Beams and pillars are style sheets,
// because they grow with the yard.
import { draw, ellipse, roundRect } from '@zero1/art';

/** The cab that runs along the beam: a little robot whose dark screen is its face. The eyes are elements of their own. */
export const CAB = draw(
  'crane-cab',
  (a) => {
    // The lamp on its head.
    a.pill(111, 6, 18, 34, 'metal', { gloss: false });
    a.ball(120, 16, 17, 16, 'coral');
    a.solid(roundRect(20, 32, 200, 128, 50), 'turquoise', { shade: 0.1 });
    a.shine(62, 50, 26, 7, -10, 0.75);
    a.flat(roundRect(47, 58, 146, 80, 38), '#0B6470');
    a.solid(roundRect(50, 60, 140, 74, 35), 'ink', { shade: 0.06 });
    a.flat('M70 74C84 66 108 64 124 66C104 72 84 84 76 100C68 96 62 82 70 74Z', '#FFFFFF', 0.12);
    // Wheels on the rail.
    for (const x of [58, 182]) {
      a.ball(x, 164, 25, 25, 'ink', { gloss: false });
      a.ball(x, 164, 13, 13, 'yellow');
    }
  },
  240,
  192,
);

/** Holds everything, also what is not made of iron. */
export const MAGNET = draw(
  'crane-magnet',
  (a) => {
    a.ring(100, 22, 20, 20, 10, 'metal');
    a.solid(roundRect(76, 34, 48, 30, 12), 'metal', { shade: 0.14 });
    const arch = 'M22 146V112C22 68 55 44 100 44C145 44 178 68 178 112V146H132V114C132 98 119 88 100 88C81 88 68 98 68 114V146Z';
    a.solid(arch, 'coral', { shade: 0.07 });
    for (const x of [22, 132]) a.solid(`M${x} 120H${x + 46}V146Q${x + 46} 154 ${x + 38} 154H${x + 8}Q${x} 154 ${x} 146Z`, 'snow', { shade: 0.12 });
    a.line('M44 92C50 76 64 66 82 62', '#FFFFFF', 9, 0.65);
  },
  200,
  158,
);

/** Stands in the way: a One with a Zero on top, on a round foot. */
export const POST = draw(
  'crane-post',
  (a) => {
    a.ball(100, 206, 70, 24, 'ink', { gloss: false, shade: 0.14 });
    a.ball(100, 198, 62, 19, 'metal', { gloss: false, shade: 0.12 });
    a.solid(roundRect(66, 60, 68, 144, 30), 'orange', {
      shade: 0.12,
      inside: (inner) => {
        for (const y of [92, 148]) inner.flat(`M60 ${y}Q100 ${y + 20} 140 ${y}V${y + 25}Q100 ${y + 45} 60 ${y + 25}Z`, '#FFFFFF', 0.92);
        inner.flat('M118 50H140V210H112Q126 130 118 50Z', '#B0441A', 0.2);
      },
    });
    a.ball(100, 44, 38, 37, 'yellow');
    a.shine(82, 104, 5, 24, 0, 0.5);
  },
  200,
  232,
);

/** Holds the plan on its cord. */
export const CLIP = draw(
  'crane-clip',
  (a) => {
    a.solid(roundRect(10, 26, 100, 36, 16), 'metal', { shade: 0.14 });
    a.ring(60, 22, 18, 18, 9, 'orange');
    a.flat(ellipse(32, 38, 12, 3.5), '#FFFFFF', 0.8);
  },
  120,
  66,
);
