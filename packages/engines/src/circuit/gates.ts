// Doors that open for some signals and not for others. The way to a lamp leads through them.
export const GATES = ['and', 'or', 'not', 'xor', 'nand'] as const;
export type Gate = (typeof GATES)[number];

const OPENS: Record<Gate, (a: boolean, b: boolean) => boolean> = {
  and: (a, b) => a && b,
  or: (a, b) => a || b,
  not: (a) => !a,
  xor: (a, b) => a !== b,
  nand: (a, b) => !(a && b),
};

/** A door, and where its signals come from: a switch, counted from 0, or a door before it. */
export interface Node {
  gate: Gate;
  from: ({ switch: number } | { door: number })[];
}

/** Every way to set some switches, from all off to all on. The first switch changes slowest, as in every such table. */
export const settings = (count: number): boolean[][] => Array.from({ length: 2 ** count }, (_, row) => Array.from({ length: count }, (_, i) => ((row >> (count - 1 - i)) & 1) === 1));

/** Which doors are open. The last one leads to the lamp. Where a door is missing, nothing gets through any more. */
export function run(nodes: readonly Node[], switches: readonly boolean[], gap: number | null = null): boolean[] {
  const open: boolean[] = [];
  for (const [i, { gate, from }] of nodes.entries()) {
    if (gap !== null && i >= gap) {
      open.push(false);
      continue;
    }
    const [a, b = false] = from.map((source) => ('switch' in source ? switches[source.switch] : open[source.door]));
    open.push(OPENS[gate](a, b));
  }
  return open;
}
export const shines = (nodes: readonly Node[], switches: readonly boolean[]) => run(nodes, switches).at(-1) === true;

/** What a door lets through, for the sign above it. */
export const passes = (gate: Gate): boolean[][] => settings(inputs(gate)).filter(([a, b = false]) => OPENS[gate](a, b));
export const inputs = (gate: Gate) => (gate === 'not' ? 1 : 2);
/** All settings that make the lamp shine. */
export const ways = (nodes: readonly Node[], count: number) => settings(count).filter((switches) => shines(nodes, switches));

/** The same doors, with others in some places. */
export const fill = (nodes: readonly Node[], places: readonly number[], doors: readonly Gate[]): Node[] => nodes.map((node, i) => (places.includes(i) ? { ...node, gate: doors[places.indexOf(i)] } : node));
export const isSameTable = (a: readonly Node[], b: readonly Node[], count: number) => settings(count).every((switches) => shines(a, switches) === shines(b, switches));
