// Works out what flows through every part, as in a real circuit: voltages in the nodes, resistances
// between them, and a battery that cannot give more than its inner resistance allows.
import { connectedTo, endsOf, isInsulator, opposite, type Kind, type Placed, type Side } from './parts.ts';

/** Volts and ohms. */
const VOLTAGE = 3;
const INNER = 0.5;
const WIRE = 0.002;
const OHMS: Partial<Record<Kind, number>> = { lamp: 10, motor: 10, buzzer: 20, resistor: 10 };
/** A coloured light needs this voltage to begin, and only in its direction. */
const LED = { drop: 1.6, ohms: 4 } as const;
/** So much never flows through a sensible circuit. The fuse of the battery opens. */
const FUSE = 3;
/** Less than this is nothing. */
const NOTHING = 1e-6;

/** What one lamp makes of one battery. */
const FULL = (VOLTAGE / (INNER + OHMS.lamp!)) ** 2 * OHMS.lamp!;
/** Weaker lamps stay dark. */
const FAINT = 0.03;

export interface Reading {
  /** Amperes that flow into the part at each of its ends, in the order of `endsOf`. Negative: they flow out. */
  flows: number[];
  /** Of a lamp: 1 is one lamp at one battery. Of a motor and a buzzer: how strongly it runs. 0 is dark or still. */
  power: number;
}
export interface Result {
  readings: Map<string, Reading>;
  /** Batteries whose fuse has opened, because nothing slowed the current down. */
  shorted: string[];
  /** The parts through which that much would have flowed. */
  hot: string[];
}

export interface Settings {
  /** Ids of the switches that are closed. */
  closed?: readonly string[];
  /** Ids of parts that were taken out. */
  out?: readonly string[];
}

interface Element {
  part: Placed;
  /** Which end of the part each side of it belongs to. */
  ends: [number, number | null];
  a: number;
  b: number;
  ohms: number;
  /** Pushes the current from a to b. */
  volts: number;
  isLed: boolean;
}

/** The current through every part of the board. Nothing here knows about the screen. */
export function simulate(parts: readonly Placed[], { closed = [], out = [] }: Settings = {}): Result {
  const here = parts.filter(({ id }) => !out.includes(id));
  const { elements, nodes } = wire(here, closed);
  const shorted: string[] = [];
  let hot: string[] = [];
  let currents = solve(elements, nodes);
  for (;;) {
    const blown = elements.flatMap(({ part }, i) => (part.kind === 'battery' && !shorted.includes(part.id) && Math.abs(currents[i]) > FUSE ? part.id : []));
    if (blown.length === 0) break;
    hot = [...new Set([...hot, ...elements.flatMap(({ part }, i) => (Math.abs(currents[i]) > FUSE ? part.id : []))])];
    shorted.push(...blown);
    currents = solve(elements, nodes, (element) => shorted.includes(element.part.id));
  }
  const readings = new Map(parts.map((part): [string, Reading] => [part.id, { flows: endsOf(part).map(() => 0), power: 0 }]));
  elements.forEach(({ part, ends: [from, to] }, i) => {
    const current = Math.abs(currents[i]) < NOTHING ? 0 : currents[i];
    const reading = readings.get(part.id)!;
    reading.flows[from] += current;
    if (to !== null) reading.flows[to] -= current;
    reading.power = powerOf(part.kind, current);
  });
  return { readings, shorted, hot };
}

function powerOf(kind: Kind, current: number): number {
  if (kind === 'led') return current > NOTHING ? Math.min(1.2, current / 0.2) : 0;
  const power = ((OHMS[kind] ?? 0) * current ** 2) / FULL;
  if (kind === 'lamp' || kind === 'motor') return power < FAINT ? 0 : power;
  return kind === 'buzzer' && power >= FAINT ? 1 : 0;
}

/** Names the nodes, and writes down what lies between them. */
function wire(parts: readonly Placed[], closed: readonly string[]): { elements: Element[]; nodes: number } {
  const names = new Map<string, number>();
  const node = (name: string) => names.get(name) ?? names.set(name, names.size).get(name)!;
  /** Two parts that touch share this node. An end that touches nothing has one for itself. */
  const end = (part: Placed, side: Side) => {
    const other = connectedTo(parts, part, side);
    if (!other) return node(`${part.id} ${side}`);
    return node([`${part.id} ${side}`, `${other.id} ${opposite(side)}`].sort().join(' '));
  };
  const elements = parts.flatMap((part): Element[] => {
    const { kind, id } = part;
    const ends = endsOf(part).map((side) => end(part, side));
    const base = { part, volts: 0, isLed: false, ohms: OHMS[kind] ?? WIRE };
    if (kind === 'tee') return ends.map((a, i) => ({ ...base, ends: [i, null], a, b: node(`${id} middle`) }));
    if (isInsulator(kind) || ((kind === 'switch' || kind === 'push') && !closed.includes(id))) return [];
    const whole: Element = { ...base, ends: [0, 1], a: ends[0], b: ends[1] };
    if (kind === 'battery') return [{ ...whole, ohms: INNER, volts: VOLTAGE }];
    if (kind === 'led') return [{ ...whole, ohms: LED.ohms, volts: -LED.drop, isLed: true }];
    return [whole];
  });
  return { elements, nodes: names.size };
}

/** Finds out which coloured lights let the current through, by trying. */
function solve(elements: readonly Element[], nodes: number, isOpen: (element: Element) => boolean = () => false): number[] {
  const blocked = new Set<Element>();
  for (let tries = 0; ; tries++) {
    const isOut = (element: Element) => blocked.has(element) || isOpen(element);
    const volts = voltages(elements.filter((element) => !isOut(element)), nodes);
    const flow = ({ a, b, volts: push, ohms }: Element) => (volts[a] - volts[b] + push) / ohms;
    const wrong = elements.filter((element) => element.isLed && !isOpen(element) && blocked.has(element) === flow(element) > NOTHING);
    if (wrong.length === 0 || tries > 20) return elements.map((element) => (isOut(element) ? 0 : flow(element)));
    // One after the other, or two lights that depend on each other would change for ever.
    const [first] = wrong;
    if (!blocked.delete(first)) blocked.add(first);
  }
}

/** What flows into a node flows out again. That gives one equation for every node. */
function voltages(elements: readonly Element[], nodes: number): number[] {
  const rows = Array.from({ length: nodes }, () => new Float64Array(nodes + 1));
  const group = Array.from({ length: nodes }, (_, i) => i);
  const root = (i: number): number => (group[i] === i ? i : (group[i] = root(group[i])));
  for (const { a, b, ohms, volts } of elements) {
    if (a === b) continue;
    group[root(a)] = root(b);
    rows[a][a] += 1 / ohms;
    rows[b][b] += 1 / ohms;
    rows[a][b] -= 1 / ohms;
    rows[b][a] -= 1 / ohms;
    rows[a][nodes] -= volts / ohms;
    rows[b][nodes] += volts / ohms;
  }
  // Only differences count, so one node of every island has zero volts.
  for (let i = 0; i < nodes; i++) {
    if (root(i) !== i) continue;
    rows[i].fill(0);
    rows[i][i] = 1;
  }
  return eliminate(rows);
}

/** Gauss, with the biggest number of a column on the diagonal. */
function eliminate(rows: Float64Array[]): number[] {
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    let best = i;
    for (let row = i + 1; row < n; row++) if (Math.abs(rows[row][i]) > Math.abs(rows[best][i])) best = row;
    [rows[i], rows[best]] = [rows[best], rows[i]];
    for (let row = i + 1; row < n; row++) {
      const share = rows[row][i] / rows[i][i];
      if (share === 0) continue;
      for (let col = i; col <= n; col++) rows[row][col] -= share * rows[i][col];
    }
  }
  const result = Array.from({ length: n }, () => 0);
  for (let i = n - 1; i >= 0; i--) {
    let rest = rows[i][n];
    for (let col = i + 1; col < n; col++) rest -= rows[i][col] * result[col];
    result[i] = rest / rows[i][i];
  }
  return result;
}
