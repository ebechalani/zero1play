// How big everything is, so that it fits every screen without scrolling.
import type { Size } from '@zero1/engine-sdk';

const clamp = (value: number, least: number, most: number) => Math.min(most, Math.max(least, value));

/** How the signs stand between the bowls: one, two above each other, or two by two. */
export const signRows = (signs: number) => Math.min(2, signs);
export const signColumns = (signs: number) => (signs > 2 ? 2 : 1);

export interface StonesPlan {
  shape: 'wide' | 'tall';
  gap: number;
  stone: number;
  sign: number;
  friend: number;
  /** Height of the sums below the stones, and how many stand side by side. */
  way: number;
  columns: number;
}

/** Sizes as shares of a stone: the tray and the machine around it. */
export const TRAY = { place: 1.2, edge: 0.3, height: 1.42 };
export const MACHINE = { bowl: 1.24, edge: 0.62, height: 1.66 };
/** The two buttons are larger on a large screen. */
export const buttonsOf = ({ width, height }: Size) => (Math.min(width, height) > 620 ? 'lg' : 'md');
const HIGH = { md: 64, lg: 82 };

export function planStones({ width, height }: Size, { count, signs, scale }: { count: number; signs: number; scale: number }): StonesPlan {
  const shape = width / height > 1.2 ? 'wide' : 'tall';
  const gap = clamp(Math.min(width, height) * 0.026, 6, 22);
  const buttons = HIGH[buttonsOf({ width, height })];
  const columns = shape === 'tall' && count > 3 ? 2 : count - 1;
  const way = shape === 'tall' ? (count > 3 ? clamp(height * 0.13, 48, 96) : clamp(height * 0.08, 32, 56)) : clamp(height * 0.12, 32, 68);
  /** The signs grow with the stones, but a finger always hits them. */
  const signOf = (stone: number) => (signs === 1 ? stone * 0.72 : clamp(stone * 0.68, 46, 104));
  const machineHeight = (stone: number) => Math.max(stone * MACHINE.height, signRows(signs) * (signOf(stone) + 6) + stone * 0.2);
  const machineWidth = (stone: number) => stone * (MACHINE.bowl * 2 + MACHINE.edge) + signColumns(signs) * (signOf(stone) + 6);
  const trayWidth = (stone: number) => stone * (TRAY.place * count + TRAY.edge);

  const friendIn = (stone: number) => {
    const work = machineHeight(stone) + stone * TRAY.height + way + (gap + stone * 0.1) * 2;
    if (shape === 'wide') return work > height - 4 ? 0 : Math.min(width * 0.3, height - buttons - gap * 2);
    return Math.min(width * 0.66, height - work - gap - 4);
  };
  let stone = 220 * Math.max(1, scale);
  for (; stone > 40; stone -= 1) {
    const friend = friendIn(stone);
    const room = shape === 'wide' ? width - friend - gap * 3 : width - 8;
    const fits = Math.max(machineWidth(stone), trayWidth(stone)) <= room;
    if (fits && friend >= (shape === 'wide' ? 100 : Math.min(height * 0.28, width * 0.6))) break;
  }
  return { shape, gap, stone, sign: signOf(stone), friend: Math.max(90, friendIn(stone)), way, columns };
}

export interface TargetPlan {
  shape: 'wide' | 'tall';
  gap: number;
  board: number;
  /** One place for a number in the sum. */
  slot: number;
  /** The width of everything beside or below the target. */
  panel: number;
  /** Height of the arrows that wait, and of the numbers to choose from. */
  quiver: number;
}

/** The sum has a place for each arrow, one for the result, and signs between them. */
export const sumEms = (arrows: number) => arrows * 1.36 + 1.95;

export function planTarget({ width, height }: Size, { arrows, rows, scale }: { arrows: number; rows: number; scale: number }): TargetPlan {
  const shape = width / height > 1.2 ? 'wide' : 'tall';
  const gap = clamp(Math.min(width, height) * 0.03, 6, 24);
  if (shape === 'wide') {
    // On a phone the sum needs its room more than the target does.
    const board = Math.min(height - 6, width * 0.54, Math.max(190, width - gap * 2 - sumEms(arrows) * 31));
    const panel = Math.min(width - board - gap * 2, 720 * Math.max(1, scale));
    const slot = Math.min(panel / sumEms(arrows), (height * 0.42) / rows / 1.3, 110 * Math.max(1, scale));
    const left = height - rows * (slot * 1.3 + gap) - HIGH[buttonsOf({ width, height })] - gap * 2;
    return { shape, gap, board, slot, panel, quiver: clamp(left, 56, 190 * Math.max(1, scale)) };
  }
  const panel = Math.min(width - 8, 620);
  const slot = Math.min(panel / sumEms(arrows), (height * 0.24) / rows / 1.3, 100);
  const quiver = clamp(height * 0.17, 56, 150);
  return { shape, gap, board: Math.min(width - 8, height - rows * (slot * 1.3 + gap) - quiver - gap - 6), slot, panel, quiver };
}
