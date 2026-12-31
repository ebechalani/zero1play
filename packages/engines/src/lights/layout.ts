// Where the house stands and how big its windows are, in pixels, for every shape of the stage. The
// windows are what children touch, so they get as much room as there is, and the roof what is left.
import type { Size } from '@zero1/engine-sdk';
import { clamp } from '../kit/pictures.ts';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Round {
  x: number;
  y: number;
  r: number;
}
export interface Plan extends Size {
  /** The place of one window with the wall around it. */
  cell: { w: number; h: number };
  wall: Box;
  roof: Box;
  /** The storey with the door below the windows, or the small house beside them. */
  door: (Box & { isBeside: boolean }) | null;
  /** The upper edge of the lawn. */
  ground: number;
  /** What everybody wants: on the roof, or on a post beside the house. */
  sign: Round & { hasPost: boolean };
  moon: Round;
  trees: Round[];
  tool: number;
}

/** A window may be a little wider than high, or a little higher than wide. */
const [WIDEST, HIGHEST] = [1.3, 1.12];
/** Lower windows are hard to hit with a finger. */
const LOW = 48;

export function planHouse(stage: Size, size: number): Plan {
  const plan = planWith(stage, size, false);
  return plan.cell.h < LOW && plan.cell.h < plan.cell.w ? planWith(stage, size, true) : plan;
}

/** On a phone that lies on its side, a slim roof and hardly any lawn leave the room to the windows. */
function planWith({ width, height }: Size, size: number, isSlim: boolean): Plan {
  const margin = isSlim ? 4 : clamp(Math.min(width, height) * 0.025, 6, 18);
  const lawn = isSlim ? 10 : clamp(height * 0.09, 14, 62);
  const lowRoof = isSlim ? 20 : clamp(height * 0.17, 34, 130);
  const pad = isSlim ? 3 : clamp(Math.min(width, height) * 0.022, 4, 16);
  const eaves = clamp(width * 0.018, 5, 22);

  const most = (width - 2 * (margin + eaves + pad)) / size;
  let h = (height - lawn - margin - lowRoof - 2 * pad) / size;
  const w = Math.min(most, h * (isSlim ? 1.5 : WIDEST));
  h = Math.min(h, w * HIGHEST);
  const wall: Box = { x: (width - w * size) / 2 - pad, y: 0, w: w * size + 2 * pad, h: h * size + 2 * pad };

  // An upright screen has room above and below: for a storey with a door, a higher roof, and more sky.
  let spare = height - lawn - margin - lowRoof - wall.h;
  const below = spare > 80 ? Math.min(spare * 0.45, h * 1.05, 150) : 0;
  spare -= below;
  const roofHigh = lowRoof + clamp(spare * 0.5, 0, wall.w * 0.42 - lowRoof);
  spare -= Math.max(0, roofHigh - lowRoof);
  const ground = height - lawn - Math.max(0, spare) * 0.4;
  wall.y = ground - below - wall.h;
  const roof: Box = { x: wall.x - eaves, y: wall.y - roofHigh, w: wall.w + 2 * eaves, h: roofHigh + pad * 0.6 };

  const side = wall.x - eaves;
  const beside = Math.min(side * 0.5, 190);
  const isBeside = below === 0 && beside > 70;
  const doorHigh = Math.min(beside * 1.15, wall.h * 0.62);
  const door = below > 0 ? { x: wall.x, y: wall.y + wall.h - pad * 0.5, w: wall.w, h: below + pad * 0.5, isBeside: false } : isBeside ? { x: wall.x + wall.w - 4, y: ground - doorHigh, w: beside, h: doorHigh, isBeside: true } : null;

  const hasPost = roofHigh < 58 && side > 74;
  const r = hasPost ? Math.min(side * 0.27, height * 0.15, 54) : Math.min(roofHigh * 0.42, wall.w * 0.15, 74);
  const sign = hasPost
    ? { x: side * 0.5, y: ground - Math.min(height * 0.42, r * 3.1), r, hasPost }
    : { x: width / 2, y: roof.y + roofHigh * 0.54, r, hasPost };

  const tool = clamp(Math.min(width, height) * 0.13, 48, 72);
  const moonR = clamp(Math.min(side * 0.34, height * 0.12), Math.min(width * 0.06, 26), 62);
  const moon = { x: margin * 0.6 + Math.max(moonR * 1.1, Math.min(side * 0.42, 210) * 0.8), y: margin + moonR * (side > 90 ? 1.35 : 1.1), r: moonR };

  // Round trees where there is room, the bigger one far from the door.
  const trees: Round[] = [];
  if (side > 120) {
    const big = Math.min(side * 0.3, wall.h * 0.21);
    trees.push({ x: Math.max(big + 6, side * 0.42), y: ground - big * 2.1, r: big });
    if (side > 260) trees.push({ x: side * 0.86 - big * 0.2, y: ground - big * 1.25, r: big * 0.55 });
    const right = wall.x + wall.w + eaves + (isBeside ? beside : 0);
    const small = Math.min((width - right) * 0.36, big * 0.8);
    if (small > 24) trees.push({ x: (right + width) / 2 + small * 0.1, y: ground - small * 1.9, r: small });
  }
  return { width, height, cell: { w, h }, wall, roof, door, ground, sign, moon, trees: hasPost ? [] : trees, tool };
}

/** The upper left corner of the windows. */
export const cornerOf = ({ wall, cell }: Pick<Plan, 'wall' | 'cell'>, size: number) => ({ x: wall.x + (wall.w - cell.w * size) / 2, y: wall.y + (wall.h - cell.h * size) / 2 });
