// The parts of an electric circuit, and how they lie on the studs of the board.

/** 0: right, 1: down, 2: left, 3: up. Clockwise, so a quarter turn adds one. */
export type Side = 0 | 1 | 2 | 3;

/** Things from the house that somebody may put into a gap. Some let the current through. */
export const CONDUCTORS = ['spoon', 'key', 'nail', 'clip'] as const;
export const INSULATORS = ['stick', 'feather', 'straw', 'eraser'] as const;
export type Thing = (typeof CONDUCTORS)[number] | (typeof INSULATORS)[number];

export const WIRES = ['wire', 'corner', 'tee'] as const;
export type Kind = (typeof WIRES)[number] | 'battery' | 'lamp' | 'switch' | 'push' | 'motor' | 'buzzer' | 'resistor' | 'led' | Thing;

export interface Part {
  id: string;
  kind: Kind;
  /** Quarter turns, clockwise. */
  rot: Side;
  /** Tells two lamps or two switches apart: 0 has a ring on it, 1 a pillar, 2 both. */
  mark?: number;
}
export interface Placed extends Part {
  x: number;
  y: number;
}
export interface Cell {
  x: number;
  y: number;
}

export const SIDES: readonly Side[] = [0, 1, 2, 3];
export const STEPS: Record<Side, Cell> = { 0: { x: 1, y: 0 }, 1: { x: 0, y: 1 }, 2: { x: -1, y: 0 }, 3: { x: 0, y: -1 } };
export const turned = (side: number, by: number) => ((((side + by) % 4) + 4) % 4) as Side;
export const opposite = (side: Side) => turned(side, 2);

/**
 * Where a part can be connected before it is turned. Of a battery the second one is the plus, and a
 * coloured light lets the current through from the first to the second.
 */
const ENDS: Partial<Record<Kind, Side[]>> = { corner: [0, 1], tee: [2, 0, 1] };
export const endsOf = ({ kind, rot }: Pick<Part, 'kind' | 'rot'>): Side[] => (ENDS[kind] ?? [2, 0]).map((side) => turned(side, rot));

export const isInsulator = (kind: Kind) => (INSULATORS as readonly string[]).includes(kind);
export const isWire = (kind: Kind) => (WIRES as readonly string[]).includes(kind);
/** What is opened and closed with a tap. */
export const isSwitch = (kind: Kind) => kind === 'switch' || kind === 'push';
/** What shows that a current flows. */
export const isConsumer = (kind: Kind) => kind === 'lamp' || kind === 'led' || kind === 'motor' || kind === 'buzzer';
/** Turned by half a circle it is another arrangement, not only for the eye. */
export const hasDirection = (kind: Kind) => kind === 'battery' || kind === 'led' || kind === 'motor';

export const at = <P extends Cell>(parts: readonly P[], { x, y }: Cell): P | undefined => parts.find((part) => part.x === x && part.y === y);
export const beside = ({ x, y }: Cell, side: Side): Cell => ({ x: x + STEPS[side].x, y: y + STEPS[side].y });
export const isOn = ({ x, y }: Cell, { cols, rows }: { cols: number; rows: number }) => x >= 0 && y >= 0 && x < cols && y < rows;

/** The other part, when both reach out to each other. */
export function connectedTo(parts: readonly Placed[], part: Placed, side: Side): Placed | undefined {
  const other = at(parts, beside(part, side));
  return other && endsOf(other).includes(opposite(side)) ? other : undefined;
}

/** The same connections, whichever way round it lies. */
export function isAlike(a: Pick<Part, 'kind' | 'rot'>, b: Pick<Part, 'kind' | 'rot'>): boolean {
  if (a.kind !== b.kind) return false;
  if (hasDirection(a.kind)) return a.rot === b.rot;
  return [...endsOf(a)].sort().join() === [...endsOf(b)].sort().join();
}
