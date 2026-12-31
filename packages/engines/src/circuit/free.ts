// The board for free building: how big it is, and what lies on it already.
import type { Difficulty } from '@zero1/core';
import { planBench } from './layout.ts';
import type { Placed } from './parts.ts';

const BOARDS = [
  { cols: 6, rows: 4 },
  { cols: 5, rows: 4 },
  { cols: 5, rows: 3 },
  { cols: 4, rows: 3 },
] as const;
/** Pixels. A bigger board is better than bigger studs, but fingers have to hit them. */
const ENOUGH = 68;

/** The biggest board with comfortable studs, or the one with the biggest studs. */
export function boardFor(size: { width: number; height: number }, parts: number, tools: number, scale: number): { cols: number; rows: number } {
  const plans = BOARDS.map((board) => ({ board, cell: planBench({ ...size, ...board, scale, parts, cases: 0, switches: 0, results: 0, tools }).cell }));
  return (plans.find(({ cell }) => cell >= ENOUGH * scale) ?? plans.reduce((best, plan) => (plan.cell > best.cell + 4 ? plan : best))).board;
}

/** A circuit with one gap, only a lamp and a battery, or nothing. */
export function starter(start: Difficulty, { cols, rows }: { cols: number; rows: number }): Placed[] {
  if (start === 3) return [];
  const [x, y] = [Math.floor((cols - 4) / 2), Math.floor((rows - 3) / 2)];
  const part = (kind: Placed['kind'], dx: number, dy: number, rot: Placed['rot'] = 0): Placed => ({ id: `start${dx}${dy}`, kind, rot, x: x + dx, y: y + dy });
  const main = [part('lamp', 1, 0), part('battery', 1, 2)];
  if (start === 2) return main;
  return [part('corner', 0, 0, 0), ...main, part('wire', 2, 0), part('corner', 3, 0, 1), part('wire', 3, 1, 1), part('corner', 3, 2, 2), part('corner', 0, 2, 3), part('wire', 0, 1, 1)];
}
