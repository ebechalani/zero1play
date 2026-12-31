// The net: threads that give way where the ball pulls at them.
import { NET, type Spot } from './pitch.ts';
import { BAR, NET_BACK } from './pitchArt.ts';

/** How far it is pulled, in units, and where: `x` from the left post. */
export interface Pull {
  x: number;
  far: number;
}

const COLUMN = 0.36;
const ROWS = 5;
/** The back of the net is a little narrower than its front. */
const NARROW = 0.16;

/** The threads as one path in units, seen from the front. (0, 0) is the foot of the left post, and up is negative. */
export function threads(width: number, tilt: number, { x, far }: Pull): { net: string; back: string } {
  const floor = -NET * tilt;
  const give = ({ x: px, y: py }: Spot): Spot => {
    if (Math.abs(far) < 0.004) return { x: px, y: py };
    const [dx, dy] = [px - x, py - (floor - 0.34)];
    const near = far * Math.exp(-(dx * dx) / 0.7 - (dy * dy) / 0.4);
    return { x: px + dx * near * 0.7, y: py + dy * near * 0.7 - near * 0.5 };
  };
  const line = (points: Spot[]) => points.map(give).map(({ x: px, y: py }, i) => `${i ? 'L' : 'M'}${px.toFixed(3)} ${py.toFixed(3)}`).join('');
  const columns = Math.round((width - 2 * NARROW) / COLUMN);
  const across = (i: number) => NARROW + ((width - 2 * NARROW) * i) / columns;
  const heights = Array.from({ length: ROWS + 1 }, (_, i) => floor - (NET_BACK * i) / ROWS);
  const top = heights.at(-1)!;
  const upright = Array.from({ length: columns + 1 }, (_, i) => line([...heights.map((y) => ({ x: across(i), y })), { x: (width * i) / columns, y: -BAR }]));
  const level = [...heights, (top - BAR) / 2].map((y) => line(Array.from({ length: columns * 2 + 1 }, (_, i) => ({ x: across(i / 2), y }))));
  // The two sides, from the posts to the back.
  const sides = [0, 1].flatMap((side) => {
    const [front, back] = side ? [width, width - NARROW] : [0, NARROW];
    return heights.map((y, i) => `M${front} ${(-BAR * i) / ROWS}L${back} ${y.toFixed(3)}`);
  });
  return { net: [...upright, ...level, ...sides].join(''), back: `M0 0L${NARROW} ${floor}H${width - NARROW}L${width} 0V${-BAR}L${width - NARROW} ${top}H${NARROW}L0 ${-BAR}Z` };
}

/** A pulled net swings back. Moves it on by `seconds`. */
export function swing(pull: Pull & { speed: number }, seconds: number): void {
  pull.speed += (-220 * pull.far - 9 * pull.speed) * seconds;
  pull.far += pull.speed * seconds;
}
