// Where everything stands: the balance, the box with what can be put on it, and the cards with facts.
import { fitGrid } from '@zero1/engine-sdk';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface Spot {
  /** The upper left corner. */
  x: number;
  y: number;
}

/** The parts of the balance, in pixels of its box. */
export interface Machine {
  width: number;
  height: number;
  /** Height of the foot. With numbers it carries the screen. */
  foot: number;
  /** From the middle to the end of the beam, and how thick it is. */
  arm: number;
  beam: number;
  /** The point around which the beam turns. */
  pivot: { x: number; y: number };
  dial: number;
  bowl: { width: number; depth: number };
  /** From the beam to the bottom of a bowl. */
  stem: number;
  /** Room for what lies in a bowl. */
  room: { width: number; height: number };
  friend: number;
}

export interface Plan {
  scale: Box;
  machine: Machine;
  supply: Box;
  /** Cards with facts, side by side or one above the other. */
  facts: Box | null;
  /** Size of a piece in the box, and where they lie. */
  size: number;
  rim: number;
  spots: Spot[];
}

export interface PlanInput {
  width: number;
  height: number;
  /** `env.scale` */
  scale: number;
  count: number;
  facts: number;
  hasScreen: boolean;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
/** The highest and lowest point of a swing, seen from the length of the arm. */
const SWING = Math.sin((17 * Math.PI) / 180);
/** So much of a bowl hides what lies in it. */
export const SUNK = 0.38;

export function planMachine(width: number, height: number, hasScreen: boolean): Machine {
  const bowlWidth = width * (width < 460 ? 0.41 : 0.385);
  const arm = (width - bowlWidth) / 2;
  const travel = arm * SWING;
  const foot = hasScreen ? clamp(Math.min(height * 0.24, width * 0.15), 40, 104) : clamp(height * 0.09, 22, 60);
  const beam = clamp(width * 0.032, 11, 26);
  const depth = clamp(bowlWidth * 0.27, 26, 84);
  const stem = beam * 0.5 + depth * 0.22;
  const pivot = { x: width / 2, y: height - foot - travel - beam * 0.9 };
  const dial = clamp((width - 2 * bowlWidth) * 0.4, 24, height * 0.16);
  return {
    width, height, foot, arm, beam, pivot, dial, stem,
    bowl: { width: bowlWidth, depth },
    room: { width: bowlWidth * 0.88, height: Math.max(20, pivot.y - travel - stem - depth * (1 - SUNK)) },
    friend: Math.min((width - 2 * bowlWidth) * 1.08, (pivot.y - dial * 0.8) * 0.8),
  };
}

/** Pieces lie on top of each other when they do not fit beside each other. `x` counts from the middle of the bowl, `y` upwards from its bottom. The next row begins a little lower than the top of the one below: `step`. */
export function pile(count: number, room: { width: number; height: number }, max: number, step = 0.9): { size: number; spots: Spot[] } {
  const rowsOf = (size: number) => {
    const across = Math.max(1, Math.floor(room.width / size));
    return { across, rows: Math.ceil(count / across) };
  };
  let size = Math.min(max, room.width, room.height);
  while (size > 16 && size * (1 + (rowsOf(size).rows - 1) * step) > room.height) size *= 0.96;
  const { across } = rowsOf(size);
  const spots = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / across);
    const inRow = Math.min(across, count - row * across);
    return { x: ((i % across) - inRow / 2) * size, y: row * size * step };
  });
  return { size, spots };
}
interface Areas {
  scale: Box;
  supply: Box;
  facts: Box | null;
  /** The box stands beside the balance, not below it. */
  isAside?: boolean;
}

/** A box in the middle of a room, never larger than the room. */
function middleOf(room: Box, width: number, height: number): Box {
  const [wide, high] = [Math.min(room.width, width), Math.min(room.height, height)];
  return { x: room.x + (room.width - wide) / 2, y: room.y + (room.height - high) / 2, width: wide, height: high };
}

export function planStage({ width, height, scale, count, facts, hasScreen }: PlanInput): Plan {
  const least = Math.min(width, height);
  const gap = clamp(least * 0.025, 8, 24);
  const rim = clamp(least * 0.024, 9, 20);
  // Upright there is more room than the balance needs, and small screens need large pieces.
  const max = clamp(least * (height > width * 1.05 ? 0.24 : 0.19), 56, 156) * scale;

  const fit = (areas: Areas): Plan & { score: number } => {
    const space = rim * 0.5;
    const edge = 1.4 * rim;
    const grid = fitGrid({ count, width: areas.supply.width - 2 * edge, height: areas.supply.height - 2 * edge, gap: space, max });
    const size = Math.max(8, grid.width);
    // The box is as large as what lies in it, and stands in the middle of its room.
    const supply = middleOf(areas.supply, Math.max(grid.cols * (size + space) + 4 * edge, areas.isAside ? 0 : areas.supply.width * 0.62), grid.rows * (size + space) + 2.4 * edge);
    const spots = Array.from({ length: count }, (_, i): Spot => {
      const row = Math.floor(i / grid.cols);
      const inRow = Math.min(grid.cols, count - row * grid.cols);
      return {
        x: supply.width / 2 + ((i % grid.cols) - inRow / 2) * (size + space) + space / 2,
        y: supply.height / 2 + (row - grid.rows / 2) * (size + space) + space / 2,
      };
    });
    // No wider and no higher than it looks good.
    const box = middleOf(areas.scale, areas.scale.height * 1.95, areas.scale.width * (hasScreen ? 0.9 : 0.84));
    if (!areas.isAside && !(areas.facts && areas.facts.y > 0)) {
      // What is left over goes above and below, not between the balance and its box.
      const spare = height - areas.scale.y - box.height - gap - supply.height;
      box.y = areas.scale.y + spare / 2;
      supply.y = box.y + box.height + gap;
    }
    const unit = Math.min(box.width / 1.45, box.height * 1.1);
    const touch = Math.min(1, size / 48) ** 2;
    return { scale: box, supply, facts: areas.facts, machine: planMachine(box.width, box.height, hasScreen), size, rim, spots, score: unit ** 0.62 * Math.min(size, max) ** 0.38 * touch };
  };

  const stacked = (share: number): Areas => {
    const low = height * share;
    const isTall = height > width * 1.05;
    const card = facts === 0 ? 0 : isTall ? clamp(height * (facts === 1 ? 0.2 : 0.15), 52, 150) : 0;
    const beside = facts === 0 || isTall ? 0 : Math.min(width * (facts === 1 ? 0.3 : 0.46), low * 1.85 * facts);
    const top = card > 0 ? card + gap : 0;
    return {
      scale: { x: 0, y: top, width, height: height - low - gap - top },
      supply: { x: beside > 0 ? beside + gap : 0, y: height - low, width: width - (beside > 0 ? beside + gap : 0), height: low },
      facts: card > 0 ? { x: 0, y: 0, width, height: card } : beside > 0 ? { x: 0, y: height - low, width: beside, height: low } : null,
    };
  };
  const aside = (share: number): Areas => {
    const wide = width * share;
    const card = facts === 0 ? 0 : Math.min(height * 0.2 * facts + 10, (wide / 1.9) * facts + gap * (facts - 1));
    const top = card > 0 ? card + gap : 0;
    return {
      scale: { x: 0, y: 0, width: width - wide - gap, height },
      supply: { x: width - wide, y: top, width: wide, height: height - top },
      facts: card > 0 ? { x: width - wide, y: 0, width: wide, height: card } : null,
      isAside: true,
    };
  };
  const ways = [...(height > width * 1.05 ? [0.24, 0.3, 0.36, 0.42] : [0.2, 0.24, 0.28, 0.33, 0.38]).map(stacked), ...(width > height ? [0.27, 0.32, 0.37, 0.42].map(aside) : [])];
  return ways.map(fit).reduce((best, plan) => (plan.score > best.score * 1.03 ? plan : best));
}
