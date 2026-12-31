// Where switches, doors, cables and the lamp stand. In units of the drawing: a door is 130 wide.
import { fitBest, type Box } from './boxes.ts';
import type { Node } from './gates.ts';

export const DOOR = { width: 130, height: 200 } as const;
/** The cables meet a door at the height of its leaf, below the sign. */
const PORT = { y: 12, apart: 30 } as const;
const [STEP, EDGE] = [186, 76];

export interface Cable {
  /** Switches count from 0. The last cable leads to the lamp. */
  from: { switch: number } | { door: number };
  to: number | 'lamp';
  points: [number, number][];
}
export interface Machine {
  width: number;
  height: number;
  switches: { x: number; y: number }[];
  /** The middle of every door. */
  doors: { x: number; y: number }[];
  lamp: { x: number; y: number };
  cables: Cable[];
}

/** Places everything from left to right in the order in which the signal passes. */
export function planMachine(nodes: readonly Node[], count: number): Machine {
  const depths: number[] = [];
  for (const { from } of nodes) depths.push(1 + Math.max(...from.map((source) => ('door' in source ? depths[source.door] : 0))));
  const columns = Math.max(...depths);
  // Two doors that stand above each other need more room than two switches.
  const isStacked = depths.some((depth, i) => depths.indexOf(depth) !== i);
  const apart = count === 1 ? 0 : isStacked ? 212 : count === 2 ? 122 : 104;
  const top = 0;
  const switches = Array.from({ length: count }, (_, i) => ({ x: EDGE, y: top + i * apart }));
  const doors: { x: number; y: number }[] = [];
  nodes.forEach(({ from }, i) => {
    const ys = from.map((source) => ('switch' in source ? switches[source.switch].y : doors[source.door].y + PORT.y));
    doors.push({ x: EDGE + STEP * depths[i], y: ys.reduce((a, b) => a + b, 0) / ys.length - PORT.y });
  });
  const last = doors.at(-1)!;
  const lamp = { x: EDGE + STEP * (columns + 1) - 8, y: last.y + PORT.y };

  const highest = Math.min(...doors.map(({ y }) => y - DOOR.height / 2), ...switches.map(({ y }) => y - 44), lamp.y - 70) - 20;
  const lowest = Math.max(...doors.map(({ y }) => y + DOOR.height / 2), ...switches.map(({ y }) => y + 44), lamp.y + 70) + 20;
  const move = ({ x, y }: { x: number; y: number }) => ({ x, y: y - highest });
  const placed = { switches: switches.map(move), doors: doors.map(move), lamp: move(lamp) };

  const way = (a: [number, number], b: [number, number]): [number, number][] => {
    if (Math.abs(a[1] - b[1]) < 1) return [a, b];
    const middle = b[0] - 34;
    return [a, [middle, a[1]], [middle, b[1]], b];
  };
  const startOf = (source: Cable['from']): [number, number] =>
    'switch' in source ? [placed.switches[source.switch].x + 50, placed.switches[source.switch].y] : [placed.doors[source.door].x + 50, placed.doors[source.door].y + PORT.y];
  const cables = nodes.flatMap(({ from }, i): Cable[] =>
    from.map((source, k) => {
      const y = placed.doors[i].y + PORT.y + (from.length === 1 ? 0 : (k * 2 - 1) * PORT.apart);
      return { from: source, to: i, points: way(startOf(source), [placed.doors[i].x - 50, y]) };
    }),
  );
  cables.push({ from: { door: nodes.length - 1 }, to: 'lamp', points: way(startOf({ door: nodes.length - 1 }), [placed.lamp.x - 30, placed.lamp.y]) });
  return { width: 2 * EDGE + STEP * (columns + 1), height: lowest - highest, ...placed, cables };
}

export interface GatesPlan {
  /** Pixels for one unit of the drawing. */
  scale: number;
  machine: Box;
  table: Box & { row: number };
  tray: (Box & { door: number }) | null;
}
/** Of the table, in rows: what a switch, the arrow and the lamp take. */
export const TABLE = { token: 0.94, arrow: 0.7, lamp: 1.1, pad: 0.36 } as const;

interface GatesRoom {
  width: number;
  height: number;
  zoom: number;
  machine: Pick<Machine, 'width' | 'height'>;
  /** Without its head. */
  rows: number;
  switches: number;
  choices: number;
}

/** The machine as big as possible, with the table and the doors to choose from beside or below it. */
export function planGates(room: GatesRoom): GatesPlan {
  for (let scale = 1.5 * room.zoom; ; scale -= 0.01) {
    // On a narrow stage the machine is small, and there is still room for big doors to choose from.
    for (const grow of [1.5, 1.25, 1]) {
      const plan = arrange(room, scale, grow, scale <= 0.2 && grow === 1);
      if (plan) return plan;
    }
  }
}

function arrange({ width, height, zoom, machine, rows, switches, choices }: GatesRoom, scale: number, grow: number, isLast: boolean): GatesPlan | null {
  const row = Math.min(Math.max(27, 58 * scale * grow), 62 * zoom);
  const door = Math.min(Math.max(50, 118 * scale * grow), 150 * zoom);
  const main = { width: machine.width * scale, height: machine.height * scale };
  const table = { width: (switches * TABLE.token + TABLE.arrow + TABLE.lamp + 2 * TABLE.pad) * row, height: (rows + 0.9 + 1.4 * TABLE.pad) * row };
  const tray = choices === 0 ? null : { width: choices * door * 1.14 + door * 0.2, height: (door * DOOR.height) / DOOR.width + door * 0.24 };
  const options = [
    { main: [[main, table], [tray]] },
    { main: [[main], [table, tray]] },
    { main: [[main], [table], [tray]] },
    { main: [[main]], side: [[table], [tray]] },
  ];
  const boxes = fitBest(options, { width, height }, Math.max(8, 22 * scale), isLast)?.boxes;
  return boxes ? { scale, machine: boxes.get(main)!, table: { ...boxes.get(table)!, row }, tray: tray && { ...boxes.get(tray)!, door } } : null;
}
