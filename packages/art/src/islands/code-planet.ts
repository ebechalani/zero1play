import { ellipse, star, type Art, type Paint, type Ramp } from '../kit.ts';
import { glow, zeroWindow, type IslandDrawing } from './details.ts';
import { foam } from './base.ts';
import { drum, flatten, poly, TILT, type Pt } from './diorama.ts';

const PLANET: Ramp = { light: '#A99BFF', base: '#6A55E0', deep: '#4531B4', shade: '#2C1F80' };
const NIGHT: Ramp = { light: '#8F80F2', base: '#5443C4', deep: '#392894', shade: '#241765' };
const [CX, CY, R] = [320, 398, 190];
const UP = Math.sqrt(1 - TILT * TILT);

/** A point on the planet in degrees: north is the top, east is right, (0, 0) faces us. */
function globe(north: number, east: number, grow = 1): Pt {
  const [n, e] = [(north * Math.PI) / 180, (east * Math.PI) / 180];
  const r = R * grow;
  const flat = r * Math.cos(n);
  return [CX + flat * Math.sin(e), CY - r * Math.sin(n) * UP + flat * Math.cos(e) * TILT];
}

/** Lays a flat path (in px, centred on 0, 0) onto the planet. */
function wrap(d: string, north: number, east: number, grow = 1): string {
  const k = 180 / Math.PI / R;
  return flatten(d, 6).map((ring) => poly(ring.map(([x, y]) => globe(north - y * k, east + (x * k) / Math.cos((north * Math.PI) / 180), grow)))).join('');
}

const square = (half: number, r: number) => `M${-half + r} ${-half}H${half - r}Q${half} ${-half} ${half} ${-half + r}V${half - r}Q${half} ${half} ${half - r} ${half}H${-half + r}Q${-half} ${half} ${-half} ${half - r}V${-half + r}Q${-half} ${-half} ${-half + r} ${-half}Z`;
const ARROW = 'M-5 20V2H-19L0 -20L19 2H5V20Z';
const TURN = 'M-20 5V-5H-2V-19L20 0L-2 19V5Z';

/** A floor tile with an arrow, like one step of a program. */
function step(a: Art, north: number, east: number, arrow: string, paint: Paint) {
  a.flat(wrap(square(30, 8), north - 1.6, east + 0.6, 1), '#241765', 0.45);
  const side = wrap(square(27, 8), north, east, 1);
  a.solid(side, paint, { shade: 0.1 });
  a.flat(wrap(square(23.5, 7), north, east, 1.018), a.linear([[0, '#CFFFF6'], [0.5, '#6FE3D3'], [1, '#2CC4B3']], 60));
  a.flat(wrap(arrow, north, east, 1.018), '#0B6470', 0.9);
}

function crater(a: Art, north: number, east: number, size: number) {
  a.flat(wrap(ellipse(0, 0, size, size), north, east), '#C3B8FF', 0.55);
  a.flat(wrap(ellipse(1.5, 1.5, size * 0.88, size * 0.88), north, east), '#3A2A9C', 0.95);
  a.flat(wrap(ellipse(size * 0.14, size * 0.16, size * 0.7, size * 0.7), north, east), '#5443C4', 0.95);
}

/** One half of the ring around the planet. Both halves have the same colours at their ends, so nobody sees where they meet. */
function ring(a: Art, half: 'back' | 'front') {
  const front = half === 'front';
  const sweep = front ? 0 : 1;
  /* The far half reaches a little under the near one, so no thin line of sea shows between them. */
  const over = front ? 0 : 3;
  const band = (rx: number, ry: number, inner: number, innerY: number) => `M${-rx} ${over}V0A${rx} ${ry} 0 0 ${sweep} ${rx} 0V${over}H${inner}V0A${inner} ${innerY} 0 0 ${1 - sweep} ${-inner} 0V${over}Z`;
  const colors: [number, string][] = [[0, '#6BE6D7'], [0.1, '#6BE6D7'], ...(front ? [[0.3, '#97F5E9'], [0.62, '#2CC4B5']] : [[0.26, '#2FB5AA'], [0.66, '#0D7F7B']]) as [number, string][], [0.9, '#12988D'], [1, '#12988D']];
  const fade = (color: string, ends: number, middle: number) => a.linear([[0, color, ends], [0.1, color, ends], [0.32, color, middle], [0.7, color, middle], [0.9, color, ends], [1, color, ends]], 0);
  a.group(`translate(${CX} ${CY + 12}) rotate(-9)`, () => {
    a.group('translate(0 7)', () => a.flat(band(300, 78, 246, 60), '#0B6470'));
    a.flat(band(300, 78, 246, 60), a.linear(colors, 0));
    a.line(`M-284 0A284 72 0 0 ${sweep} 284 0`, fade('#FFFFFF', 0.42, front ? 0.6 : 0.2), 3.4);
    a.line(`M-262 0A262 65 0 0 ${sweep} 262 0`, fade('#0B6470', 0.3, 0.3), 2.6);
  });
}

function onRing(degrees: number): Pt {
  const t = (degrees * Math.PI) / 180;
  const [x, y] = [273 * Math.cos(t), 69 * Math.sin(t)];
  const tilt = (-9 * Math.PI) / 180;
  return [CX + x * Math.cos(tilt) - y * Math.sin(tilt), CY + 12 + x * Math.sin(tilt) + y * Math.cos(tilt)];
}

function rocket(a: Art, x: number, y: number) {
  a.group(`translate(${x} ${y}) scale(.94)`, () => {
    /* Fins, nozzle, body, nose. */
    a.solid('M-28 -74C-56 -62 -66 -32 -62 0C-50 -12 -40 -18 -26 -20Z', 'turquoise', { shade: 0.12 });
    a.solid('M28 -74C56 -62 66 -32 62 0C50 -12 40 -18 26 -20Z', 'turquoise', { shade: 0.16 });
    a.solid('M-20 -20H20L25 -2Q0 7 -25 -2Z', 'metal', { shade: 0.14 });
    a.solid('M0 -204C38 -164 48 -118 45 -74C44 -48 38 -28 32 -16Q0 -5 -32 -16C-38 -28 -44 -48 -45 -74C-48 -118 -38 -164 0 -204Z', 'snow', {
      shade: 0.12,
      light: [-1, -0.2],
      inside: () => {
        a.solid('M-50 -148Q0 -132 50 -148V-220H-50Z', 'yellow', { shade: 0.1, light: [-1, -0.2] });
        a.solid('M-52 -44Q0 -30 52 -44V-30Q0 -16 -52 -30Z', 'yellow', { shade: 0.1 });
      },
    });
    zeroWindow(a, 0, -96, 17, { frame: 'yellow', light: false, rim: 6 });
    a.solid('M-7 -52C-8 -30 -5 -12 0 0C5 -12 8 -30 7 -52Q0 -58 -7 -52Z', 'turquoise', { shade: 0.12 });
    a.shine(-21, -152, 5, 17, 21, 0.85);
    a.shine(-34, -92, 4.6, 20, 3, 0.85);
  });
}

export const codePlanet: IslandDrawing = {
  draw(a) {
    /* The planet floats in the sea: shallow water and foam where it goes under. */
    const water = CY + R * 0.5;
    const foot = R * 0.866;
    foam(a, CX, water, 232, (degrees, grow) => {
      const t = (degrees * Math.PI) / 180;
      return [CX + Math.cos(t) * (foot * grow + 5), water + Math.sin(t) * (foot * grow + 5) * TILT];
    }, 4);

    ring(a, 'back');
    const body = `M${CX - foot} ${water}A${R} ${R} 0 1 1 ${CX + foot} ${water}A${foot} ${foot * TILT} 0 0 1 ${CX - foot} ${water}Z`;
    a.solid(body, PLANET, {
      shade: 0.06,
      inside: () => {
        for (const [north, east, size] of [[38, 52, 21], [8, 62, 26], [40, -58, 17], [2, -62, 21], [46, 78, 12], [-12, 24, 15], [18, -46, 10]] as const) crater(a, north, east, size);
        a.line(`M${CX - foot} ${water}A${foot} ${foot * TILT} 0 0 0 ${CX + foot} ${water}`, '#241765', 13, 0.4);
        const [sx, sy] = globe(90, 0);
        a.dot(sx + 5, sy + 25, 104, 40, a.radial([[0, '#241765', 0.6], [0.78, '#241765', 0.5], [1, '#241765', 0]]));
        a.dot(CX - 76, CY - 126, 62, 34, a.radial([[0, '#FFFFFF', 0.42], [1, '#FFFFFF', 0]]), 1, -32);
      },
    });

    /* A little program leads to the rocket. */
    step(a, 9, -21, ARROW, NIGHT);
    step(a, 30, -23, TURN, NIGHT);
    step(a, 30, 3, ARROW, NIGHT);
    step(a, 51, 3, ARROW, NIGHT);

    /* The pad, the tower and the rocket. */
    const [px, py] = globe(90, 0);
    drum(a, px, py + 14, 84, 15, NIGHT, { lid: { light: '#FFFFFF', base: '#E3EAFB', deep: '#B7C4E6', shade: '#8593C4' }, gloss: false });
    a.dot(px, py - 1, 62, 62 * TILT, a.radial([[0, '#FFE08A'], [0.7, '#FBBF24'], [1, '#F08C1A']]));
    a.dot(px, py - 1, 50, 50 * TILT, '#E3EAFB');
    for (let i = 0; i < 5; i++) {
      a.line(`M${px + 64} ${py - 14 - i * 32}L${px + 86} ${py - 30 - i * 32}M${px + 86} ${py - 14 - i * 32}L${px + 64} ${py - 30 - i * 32}`, '#8593C4', 4);
    }
    a.pill(px + 60, py - 172, 8, 172, 'metal', { gloss: false });
    a.pill(px + 82, py - 172, 8, 172, 'metal', { gloss: false });
    a.pill(px + 54, py - 180, 42, 13, 'yellow', { gloss: false });
    a.pill(px + 30, py - 132, 40, 9, 'metal', { gloss: false });
    a.pill(px + 34, py - 66, 36, 9, 'metal', { gloss: false });
    rocket(a, px - 6, py - 4);

    ring(a, 'front');
    /* Zeros and Ones travel around on the ring. */
    for (const [at, kind] of [[24, 0], [44, 1], [66, 0], [88, 0], [110, 1], [134, 1], [156, 0]] as const) {
      const [x, y] = onRing(at);
      a.dot(x + 2, y + 5, 13, 4, '#0B6470', 0.4);
      if (kind) a.pill(x - 5.5, y - 21, 11, 25, 'yellow', { gloss: false });
      else a.ring(x, y - 8, 11, 13, 7, 'yellow');
    }
    a.flat(star(66, 236, 11, 5, 5, -80, 0.4), '#FFE08A');
    a.flat(star(576, 188, 9, 4, 5, -100, 0.4), '#FFE08A');
  },
  parts: [
    { box: [88, 92, 88, 88], motion: 'float', draw: (a) => { glow(a, 132, 136, 44, '#FFE08A', 0.6); a.solid(star(132, 136, 27, 13.5, 5, -80, 0.42), 'yellow', { shade: 0.1 }); a.shine(123, 127, 5, 2.6, -40, 0.8); } },
    { box: [500, 70, 72, 72], motion: 'blink', draw: (a) => { glow(a, 536, 106, 36, '#FFE08A', 0.7); a.solid(star(536, 106, 19, 9.5, 5, -100, 0.42), 'yellow', { shade: 0.1 }); } },
    { box: [375, 16, 40, 40], motion: 'blink', draw: (a) => { glow(a, 395, 36, 20, '#FF9C8F', 0.95); a.ball(395, 36, 6.5, 6.5, 'coral'); } },
  ],
};
