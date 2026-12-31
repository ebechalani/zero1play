// How big the wagons are, and into how many rows they go. Everything is measured in widths of a wagon.
import type { Size } from '@zero1/engine-sdk';

/** A wagon is 120 × 112 in its drawing, and the locomotive 156 × 112. */
export const TALL = 112 / 120;
export const LOCO = 156 / 120;
/** From one wagon to the next, the bed of the rails below a row, and the air above it. */
export const GAP = 0.05;
export const BED = 0.15;
export const AIR = 0.12;
/** Around every wagon in the shed. */
export const AROUND = 0.05;
/** Pixels: inside the station and the shed. */
export const EDGE = 12;
const LARGEST = 290;
/** A train in one piece is easier to read than one in two rows, as long as its wagons are not smaller than this. */
const READABLE = 70;
/** How much bigger the wagons in the shed may be than those on the rails, or how much smaller. */
const RATIOS = [1, 1.08, 1.16, 1.24, 1.3, 0.92, 0.84];

export interface Room {
  /** Pixels: the width of a wagon on the rails. */
  unit: number;
  /** Places of the train in each row. The locomotive stands in the first one. */
  rows: number[][];
  /** Pixels: the width of a wagon in the shed, and how many stand side by side. */
  choice: number;
  cols: number;
  lines: number;
  /** Pixels: the roof of the shed, on which the signal stands, and the signal. */
  roof: number;
  lamp: number;
}

/** The sign in the sky says what to do. `longest` counts the letters of the longest sentence it will show. Pixels: its letters, and the room it takes from the train. */
export function planSign({ width, height }: Size, scale: number, longest: number): { letters: number; high: number } {
  const letters = Math.round(Math.min(30, Math.max(16, Math.sqrt(width * height) * 0.04)) * Math.min(1.3, scale));
  const lines = Math.ceil((longest * 0.53 * letters) / (width - 80));
  return { letters, high: Math.round(lines * letters * 1.35 + 14) };
}

/** The first row carries the locomotive as well, so it has fewer places. */
function intoRows(wagons: number, rows: number): number[][] {
  const places = Array.from({ length: wagons }, (_, i) => i);
  if (rows === 1) return [places];
  const first = Math.min(wagons, Math.max(1, Math.round((wagons + LOCO) / rows - LOCO)));
  const per = Math.ceil((wagons - first) / (rows - 1));
  return [places.slice(0, first), ...Array.from({ length: rows - 1 }, (_, i) => places.slice(first + i * per, first + (i + 1) * per))].filter((row) => row.length > 0);
}

export function planRoom({ width, height }: Size, { wagons, shed, scale, sign = 0 }: { wagons: number; shed: number; scale: number; sign?: number }): Room {
  const lamp = Math.round(Math.min(88, Math.max(56, height * 0.13)));
  const roof = Math.round(lamp * 0.62);
  const across = width - 2 * EDGE;
  // The lamp stands a little above the roof, and the train must not be behind it.
  const down = height - roof - lamp * 0.3 - 3 * EDGE - sign;
  const largest = LARGEST * scale;
  let best: Room | undefined;
  let score = 0;
  for (const count of [1, 2, 3]) {
    if (best && best.rows.length === 1 && best.unit >= READABLE) break;
    const rows = intoRows(wagons, count);
    const wide = Math.max(...rows.map((row, i) => row.length * (1 + GAP) + (i === 0 ? LOCO + GAP : 0)));
    const trainHigh = rows.length * (TALL + BED + AIR);
    for (let lines = 1; lines <= 4; lines++) {
      const cols = Math.ceil(shed / lines);
      for (const ratio of RATIOS) {
        const unit = Math.min(across / wide, (across / (cols * (1 + 2 * AROUND)) - 1) / ratio, down / (trainHigh + ratio * lines * (TALL + 2 * AROUND)), largest / Math.max(1, ratio));
        const choice = unit * ratio;
        if (unit * choice <= score * 1.01) continue;
        score = unit * choice;
        best = { unit, rows, choice, cols, lines, roof, lamp };
      }
    }
  }
  return { ...best!, unit: Math.floor(best!.unit), choice: Math.floor(best!.choice) };
}
