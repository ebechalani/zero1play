// The outlines of everything that can be moved, ready to be drawn: soft corners, and a gleam along the
// side that looks at the sun. The middle of a piece is at 0, 0.
import type { ToyColor } from '@zero1/ui';
import { boxOf, polygonOf, type Box, type Kind, type Point, type Pose } from './geometry.ts';

export type Colour = ToyColor | 'wood';

/** The simple shapes of the youngest children: a Zero, half of one, a One, and two with corners. */
export type Shape = 'circle' | 'half' | 'square' | 'triangle' | 'bar';
export interface Block extends Point {
  shape: Shape;
  /** The box around it, after it was turned. `x` and `y` are its middle. */
  width: number;
  height: number;
  /** Quarters of a circle. The dome of a half circle and the tip of a triangle look up, right, down or left. */
  turn: number;
  paint: Colour;
}

export interface Form {
  /** For the `d` of a path. */
  path: string;
  box: Box;
  /** Where the light is reflected: a short line with round ends. */
  gleam: { from: Point; to: Point; width: number };
}

const at = ({ x, y }: Point) => `${+x.toFixed(3)} ${+y.toFixed(3)}`;
const between = (a: Point, b: Point, share: number): Point => ({ x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share });
const length = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

/** A shape with straight sides and soft corners. */
function softened(corners: readonly Point[], radius: number): string {
  const parts = corners.map((corner, i) => {
    const [before, after] = [corners.at(i - 1)!, corners[(i + 1) % corners.length]];
    const [into, out] = [between(corner, before, radius / length(corner, before)), between(corner, after, radius / length(corner, after))];
    return `${i === 0 ? 'M' : 'L'}${at(into)}Q${at(corner)} ${at(out)}`;
  });
  return `${parts.join('')}Z`;
}

/** The side that looks up and to the left the most, and a gleam a little inside of it. */
function gleamAlong(corners: readonly Point[], size: number): Form['gleam'] {
  const sides = corners.map((a, i) => {
    const b = corners[(i + 1) % corners.length];
    // Points go round like a clock, so this looks outwards.
    return { a, b, out: { x: (b.y - a.y) / length(a, b), y: (a.x - b.x) / length(a, b) } };
  });
  const sunny = ({ out }: (typeof sides)[number]) => -out.x * 0.9 - out.y;
  const { a, b, out } = sides.reduce((best, side) => (sunny(side) > sunny(best) + 0.01 ? side : best));
  const inside = (share: number) => {
    const point = between(a, b, share);
    return { x: point.x - out.x * size * 1.9, y: point.y - out.y * size * 1.9 };
  };
  return { from: inside(0.34), to: inside(0.5), width: size };
}

/** One of the seven pieces, turned and flipped. */
export function formOfPiece(kind: Kind, turn: number, flip: boolean): Form {
  const corners = polygonOf({ kind, turn, flip, x: 0, y: 0 });
  return { path: softened(corners, 0.13), box: boxOf(corners), gleam: gleamAlong(corners, 0.1) };
}

export function formOfBlock({ shape, width, height, turn }: Pick<Block, 'shape' | 'width' | 'height' | 'turn'>): Form {
  const box: Box = { left: -width / 2, top: -height / 2, width, height };
  // Everything is drawn looking up and then turned by quarters.
  const [wide, high] = turn % 2 === 0 ? [width / 2, height / 2] : [height / 2, width / 2];
  const turned = (x: number, y: number): Point => [{ x, y }, { x: -y, y: x }, { x: -x, y: -y }, { x: y, y: -x }][turn];
  if (shape === 'triangle' || shape === 'square') {
    const corners = shape === 'triangle' ? [turned(0, -high), turned(wide, high), turned(-wide, high)] : [turned(-wide, -high), turned(wide, -high), turned(wide, high), turned(-wide, high)];
    return { path: softened(corners, 0.24), box, gleam: gleamAlong(corners, Math.min(0.17, width * 0.09)) };
  }
  const r = shape === 'half' ? wide : Math.min(width, height) / 2;
  const arc = (to: Point) => `A${r} ${r} 0 0 1 ${at(to)}`;
  if (shape === 'half') {
    const soft = Math.min(0.22, high * 0.25);
    const path = `M${at(turned(-wide, high - soft))}${arc(turned(wide, high - soft))}Q${at(turned(wide, high))} ${at(turned(wide - soft, high))}L${at(turned(soft - wide, high))}Q${at(turned(-wide, high))} ${at(turned(-wide, high - soft))}Z`;
    return { path, box, gleam: gleamOnRound({ x: -width * 0.22, y: -height * (turn === 2 ? 0.3 : 0.12) }, Math.min(width, height) * 0.45) };
  }
  const [x, y] = [width / 2 - r, height / 2 - r];
  // Two half circles, or four quarters with straight sides between them.
  const path = `M${at({ x: -x - r, y: -y })}${arc({ x: -x, y: -y - r })}L${at({ x, y: -y - r })}${arc({ x: x + r, y: -y })}L${at({ x: x + r, y })}${arc({ x, y: y + r })}L${at({ x: -x, y: y + r })}${arc({ x: -x - r, y })}Z`;
  return { path, box, gleam: gleamOnRound({ x: -x - r * 0.42, y: -y - r * 0.45 }, r) };
}

function gleamOnRound({ x, y }: Point, r: number): Form['gleam'] {
  return { from: { x: x - r * 0.12, y: y + r * 0.1 }, to: { x: x + r * 0.12, y: y - r * 0.1 }, width: Math.min(0.24, r * 0.22) };
}

/** Whatever can be moved is one of the seven pieces or a simple shape. */
export type Piece = { kind: Kind; block?: undefined } | { kind?: undefined; block: Block };

const seen = new Map<string, Form>();
/** The form of a piece as it is turned now. The same object every time, so nothing is drawn twice. */
export function formOf({ kind, block }: Piece, { turn, flip }: Pick<Pose, 'turn' | 'flip'>): Form {
  const key = kind ? `${kind} ${turn} ${flip}` : keyOfBlock(block);
  let form = seen.get(key);
  if (!form) seen.set(key, (form = kind ? formOfPiece(kind, turn, flip) : formOfBlock(block)));
  return form;
}
/** Two blocks with the same key fit into the same places. */
export const keyOfBlock = ({ shape, width, height, turn }: Block) => `${shape} ${width} ${height} ${turn}`;
