// Finds the arrangement in which the studs are biggest: the goal, the shelf and the buttons beside
// the board or above and below it, and the board upright or lying.
import { fitBest, type Box, type Lines, type Option, type Size } from './boxes.ts';

export interface Room {
  width: number;
  height: number;
  /** 1 to 1.6, for whiteboards. */
  scale?: number;
  cols: number;
  rows: number;
  /** Parts on the shelf. */
  parts: number;
  /** Pictures of the goal, and what each of them shows: when these switches are closed, these lamps shine. */
  cases: number;
  switches: number;
  results: number;
  tools: number;
}
export interface Plan {
  /** The size of one stud and everything on it. */
  cell: number;
  /** Quarter turns by which the board is shown. */
  turn: 0 | 1;
  board: Box;
  goal: (Box & { icon: number; stacked: boolean }) | null;
  shelf: Box & { tile: number; cols: number };
  tools: (Box & { size: number; cols: number }) | null;
}

/** Around the studs, as a share of a stud. */
export const RIM = 0.26;
/** Between the board and what is around it, as a share of a stud. */
const GAP = 0.16;
/** Of a tile on the shelf: the space to its neighbours. */
export const TILE_GAP = 0.12;
export const GOAL = { arrow: 0.8, tick: 0.8, height: 1.22, pad: 0.24, ends: 0.24 } as const;
/** Two lines that can still be read, however small the pictures below them are. */
export const goalText = (icon: number) => Math.max(1.05 * icon, 42);
const [SMALLEST, BIGGEST] = [30, 150];

function goalSize({ cases, switches, results }: Room, icon: number, stacked: boolean): Size {
  const [each, line] = [(switches + (switches > 0 ? GOAL.arrow : 0) + results + GOAL.tick + GOAL.ends) * icon, GOAL.height * icon];
  const pad = GOAL.pad * icon;
  return {
    width: Math.max(icon * 4.6, 160, stacked ? each : cases * each + (cases - 1) * pad) + 2 * pad,
    height: (stacked ? cases : 1) * line + 1.8 * pad + goalText(icon),
  };
}
const shelfSize = (parts: number, tile: number, cols: number): Size => {
  const step = tile * (1 + TILE_GAP);
  return { width: cols * step + tile * 0.2, height: Math.ceil(parts / cols) * step + tile * 0.2 };
};

/** Everything there is to arrange, one of the ways to do it. */
interface Way extends Option {
  stacked: boolean;
  shelfCols: number;
  goal: Size | null;
  shelf: Size | null;
  tools: (Size & { cols: number }) | null;
}

/** The board stands upright only where that makes the studs clearly bigger. */
export function planBench(room: Room): Plan {
  const [lying, upright] = [planTurned(room, 0), planTurned(room, 1)];
  return upright.cell > lying.cell * 1.1 ? upright : lying;
}

function planTurned(room: Room, turn: 0 | 1): Plan {
  const { width, height, parts, cases, tools, scale = 1 } = room;
  const [cols, rows] = turn === 0 ? [room.cols, room.rows] : [room.rows, room.cols];
  for (let cell = BIGGEST * scale; ; cell -= 1) {
    // Fingers need 48 pixels at least, and a small board does not have to have huge parts beside it.
    const tile = Math.min(Math.max(48, cell * 0.94), 118 * scale);
    const icon = Math.min(Math.max(22, cell * 0.56), 62 * scale);
    const size = Math.min(Math.max(48, cell * 0.8), 84 * scale);
    const toolboxes = [tools, tools / 2].filter((n) => n >= 2 && n % 1 === 0).map((n) => ({ width: n * size * 1.18, height: (tools / n) * size * 1.14, cols: n }));
    const ways: Way[] = [];
    const board = { width: (cols + 2 * RIM) * cell, height: (rows + 2 * RIM) * cell };
    for (const stacked of cases > 1 ? [true, false] : [true]) {
      const goal = cases > 0 ? goalSize(room, icon, stacked) : null;
      for (let shelfCols = 1; shelfCols <= Math.max(1, parts); shelfCols++) {
        const shelf = parts > 0 ? shelfSize(parts, tile, shelfCols) : null;
        // Best is a shelf whose last row is full.
        const cost = parts % shelfCols === 0 ? 0 : 0.25;
        const lowers: { tools: Way['tools']; lower: Lines }[] = toolboxes.length === 0 ? [{ tools: null, lower: [[shelf]] }] : toolboxes.flatMap((tools) => [{ tools, lower: [[shelf], [tools]] }, { tools, lower: [[shelf, tools]] }]);
        for (const { tools, lower } of lowers) {
          const base = { stacked, shelfCols, goal, shelf, tools };
          ways.push({ ...base, main: [[board]], side: [[goal], ...lower], cost: cost + (stacked ? 0 : 0.2) });
          ways.push({ ...base, main: [[goal], [board], ...lower], cost: cost + (stacked && cases > 1 ? 0.2 : 0) });
          if (goal) ways.push({ ...base, main: [[board, goal], ...lower], cost: cost + (stacked ? 0.1 : 0.3) });
        }
      }
    }
    const best = fitBest(ways, { width, height }, Math.max(8, Math.min(26, cell * GAP)), cell <= SMALLEST);
    if (!best) continue;
    const { option: { stacked, shelfCols, goal, shelf, tools: toolbox }, boxes } = best;
    const nowhere = { x: 0, y: 0, width: 0, height: 0 };
    return {
      cell,
      turn,
      board: boxes.get(board)!,
      goal: goal && { ...boxes.get(goal)!, icon, stacked },
      shelf: { ...(shelf ? boxes.get(shelf)! : nowhere), tile, cols: shelfCols },
      tools: toolbox && { ...boxes.get(toolbox)!, cols: toolbox.cols, size },
    };
  }
}

/** The part of the board that a stud of the round is shown on, and how parts on it are turned. */
export const shown = ({ x, y }: { x: number; y: number }, rows: number, turn: 0 | 1) => (turn === 0 ? { x, y } : { x: rows - 1 - y, y: x });
