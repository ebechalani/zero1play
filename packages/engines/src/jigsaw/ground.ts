// The friendly ground behind a single thing. It is made of Zeros and Ones in many colours, so that every
// piece shows something of its own and can be told from the others.
import { Art, mix, RAMPS, type RampName } from '@zero1/art';
import { createRng } from '@zero1/core';

const SIDE = 1000;
/** The wall, the floor, and what lies around. */
const PALETTES: { wall: RampName; floor: RampName; toys: RampName[] }[] = [
  { wall: 'sky', floor: 'leaf', toys: ['yellow', 'coral', 'purple', 'orange', 'blue', 'pink'] },
  { wall: 'yellow', floor: 'orange', toys: ['turquoise', 'coral', 'blue', 'purple', 'leaf', 'pink'] },
  { wall: 'pink', floor: 'purple', toys: ['yellow', 'turquoise', 'orange', 'blue', 'leaf', 'coral'] },
  { wall: 'turquoise', floor: 'blue', toys: ['yellow', 'pink', 'orange', 'coral', 'leaf', 'purple'] },
  { wall: 'purple', floor: 'turquoise', toys: ['yellow', 'coral', 'leaf', 'orange', 'pink', 'blue'] },
];

/** `aspect` is the width of the picture divided by its height. */
export function groundOf(seed: number, aspect: number): string {
  const [width, height] = [Math.round(SIDE * Math.max(1, aspect)), Math.round(SIDE * Math.max(1, 1 / aspect))];
  const rng = createRng(seed);
  const { wall, floor, toys } = rng.pick(PALETTES);
  const [light, ground] = [RAMPS[wall], RAMPS[floor]];
  const art = new Art('ground', width, height);
  const [middle, horizon] = [width / 2, height * 0.7];

  art.flat(`M0 0H${width}V${height}H0Z`, art.linear([[0, mix(light.light, '#FFFFFF', 0.25)], [0.7, mix(light.light, light.base, 0.4)], [1, mix(light.light, light.base, 0.7)]], 60));
  // A sun of Zeros behind the thing makes it stand out from the wall.
  for (const [radius, opacity] of [[0.62, 0.22], [0.5, 0.3], [0.38, 0.42]]) art.dot(middle, height * 0.48, SIDE * radius, SIDE * radius, '#FFFFFF', opacity);
  const hill = (left: number, right: number) => `M0 ${height}V${left}Q${width * 0.3} ${horizon - 70} ${width * 0.55} ${horizon - 20}T${width} ${right}V${height}Z`;
  art.flat(hill(horizon + 30, horizon - 60), art.linear([[0, mix(ground.light, ground.base, 0.15)], [1, mix(ground.light, ground.base, 0.7)]]));
  art.flat(`M0 ${height}V${height * 0.86}Q${width * 0.4} ${height * 0.76} ${width} ${height * 0.9}V${height}Z`, art.linear([[0, mix(ground.light, ground.base, 0.65)], [1, mix(ground.base, ground.deep, 0.35)]]));
  art.shadow(middle, height * 0.88, SIDE * 0.38, SIDE * 0.07, 0.28, ground.shade);

  // All around the edge, one toy after the other: no two neighbours of the same colour.
  const [across, down] = [Math.round((width / SIDE) * 4), Math.round((height / SIDE) * 4)];
  const places = Array.from({ length: (across + 1) * (down + 1) }, (_, i) => [i % (across + 1), Math.floor(i / (across + 1))]).filter(
    ([col, row]) => col === 0 || row === 0 || col === across || row === down,
  );
  const colours = rng.shuffle(toys);
  places.forEach(([col, row], i) => {
    const inside = (step: number, steps: number, length: number) => length * (0.085 + (0.83 * step) / steps) + rng.int(-28, 28);
    const [x, y] = [inside(col, across, width), inside(row, down, height)];
    const [paint, size] = [colours[i % colours.length], rng.int(40, 62)];
    const kind = (i + rng.int(0, 1)) % 3;
    if (kind === 0) art.ring(x, y, size, size, size * 0.55, paint);
    else if (kind === 1) art.pill(x - size * 0.36, y - size, size * 0.72, size * 2, paint, { rotate: rng.int(-60, 60) });
    else art.ball(x, y, size * 0.78, size * 0.78, paint);
  });
  return art.toSvg();
}
