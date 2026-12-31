// Where everybody stands in the tree, and how the ribbons run. Pure: the stage and the worksheet draw what this says.
import type { Person } from './families.ts';

export interface Union {
  /** One or two of them. */
  parents: string[];
  children: string[];
}

/** Everybody who has children together. */
export function unionsOf(people: readonly Person[]): Union[] {
  const unions = new Map<string, Union>();
  for (const { id, parents } of people) {
    if (parents.length === 0) continue;
    const key = [...parents].sort().join();
    const union = unions.get(key) ?? { parents: [...parents], children: [] };
    union.children.push(id);
    unions.set(key, union);
  }
  return [...unions.values()];
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** The places nearest to those that are wished, in the same order and at least one apart, between 0 and `last`. */
function spread(wished: number[], last: number): number[] {
  const blocks: { sum: number; count: number }[] = [];
  wished.forEach((wish, i) => {
    let block = { sum: wish - i, count: 1 };
    while (blocks.length > 0 && blocks.at(-1)!.sum / blocks.at(-1)!.count > block.sum / block.count) {
      const before = blocks.pop()!;
      block = { sum: block.sum + before.sum, count: block.count + before.count };
    }
    blocks.push(block);
  });
  const slack = last - (wished.length - 1);
  return blocks.flatMap(({ sum, count }) => Array<number>(count).fill(Math.min(slack, Math.max(0, sum / count)))).map((x, i) => x + i);
}

export interface Seats {
  /** In widths of one person. */
  cols: number;
  rows: number;
  /** The middle of everybody: from 0 to cols - 1. */
  x: ReadonlyMap<string, number>;
  row: ReadonlyMap<string, number>;
  unions: Union[];
}

/** Children stand below their parents and parents above their children, as well as it goes. */
export function seat(people: readonly Person[]): Seats {
  const rows: Person[][] = [];
  for (const person of people) (rows[person.row] ??= []).push(person);
  const unions = unionsOf(people);
  const cols = Math.max(...rows.map((row) => row.length));
  const x = new Map(rows.flatMap((row) => row.map(({ id }, i) => [id, i + (cols - row.length) / 2] as const)));
  const at = (id: string) => x.get(id)!;
  for (let turn = 0; turn < 40; turn++) {
    for (const row of turn % 2 ? rows : rows.toReversed()) {
      const wished = row.map(({ id }) => {
        const wishes = unions.flatMap(({ parents, children }) => {
          if (children.includes(id)) return at(id) + mean(parents.map(at)) - mean(children.map(at));
          return parents.includes(id) ? at(id) + mean(children.map(at)) - mean(parents.map(at)) : [];
        });
        return wishes.length > 0 ? mean([...wishes, at(id)]) : at(id);
      });
      spread(wished, cols - 1).forEach((place, i) => x.set(row[i]!.id, place));
    }
  }
  return { cols, rows: rows.length, x, row: new Map(people.map(({ id, row }) => [id, row])), unions };
}

/* ---------- Pixels ---------- */

export interface Point {
  x: number;
  y: number;
}

export interface Tree {
  /** Diameter of a face. */
  face: number;
  /** Height of a name, half of which lies on the face. */
  label: number;
  /** How far below the face something hangs: half of the name, and on paper a box to write in. */
  hang: number;
  /** How wide a name may be. */
  room: number;
  /** The middle of every face. */
  at: ReadonlyMap<string, Point>;
  unions: Union[];
}

export const BIGGEST = 170;
/** Names are not smaller than this on a phone. Only below a tiny face they are, because they would hide it. */
const SMALLEST_LABEL = 22;
/** Half of a name hangs below the face. Then a ribbon needs some room before the next face begins. */
const LABEL = 0.23;
const RIBBON = 0.16;

const labelFor = (face: number) => Math.max(Math.min(SMALLEST_LABEL, face * 0.42), face * LABEL);

/** The biggest face that fits. `box` is the height of something more below every name. */
export function faceFor({ cols, rows }: Pick<Seats, 'cols' | 'rows'>, { width, height }: { width: number; height: number }, box = 0): number {
  const step = width / cols;
  let face = Math.min(BIGGEST, step - Math.max(4, step * 0.08));
  const needed = (face: number) => rows * (face + labelFor(face) / 2 + box) + (rows - 1) * Math.max(8, face * RIBBON);
  while (face > 20 && needed(face) > height) face -= 1;
  return Math.floor(face);
}

/** Rows never stand further apart than so many faces. */
export const ROW = 2.1;

/** The biggest tree that fits into a box, in its middle. */
export function growTree(seats: Seats, box: { width: number; height: number }, below = 0): Tree {
  const face = faceFor(seats, box, below);
  const label = labelFor(face);
  const hang = label / 2 + below;
  // Neither a lonely row nor a wide window pulls people too far apart.
  const step = Math.min(box.width / seats.cols, face * 1.7);
  const rise = seats.rows > 1 ? Math.min((box.height - face - hang) / (seats.rows - 1), face * ROW + below) : 0;
  const left = (box.width - step * (seats.cols - 1)) / 2;
  const top = (box.height - rise * (seats.rows - 1) - hang) / 2;
  const at = new Map([...seats.x].map(([id, x]) => [id, { x: left + x * step, y: top + seats.row.get(id)! * rise }]));
  return { face, label, hang, room: step - 3, at, unions: seats.unions };
}

/* ---------- Ribbons ---------- */

/** Where a couple is joined, and where their children hang. */
function jointOf({ at, hang }: Tree, { parents, children }: Union): Point & { bar: number } {
  const [top, bottom] = [at.get(parents[0]!)!.y, at.get(children[0]!)!.y];
  // In the middle between what hangs below the parents and the heads of the children.
  return { x: mean(parents.map((id) => at.get(id)!.x)), y: top, bar: (top + hang + bottom) / 2 };
}

/** A line through points, whose corners are as round as there is room. */
export function bend(points: readonly Point[], round: number): string {
  const line = points.filter((point, i) => i === 0 || Math.hypot(point.x - points[i - 1]!.x, point.y - points[i - 1]!.y) > 0.5);
  const n = (value: number) => value.toFixed(1);
  const towards = (from: Point, to: Point, far: number) => {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const share = Math.min(far, length / 2) / length;
    return `${n(from.x + (to.x - from.x) * share)} ${n(from.y + (to.y - from.y) * share)}`;
  };
  return line.map((point, i) => {
    const [before, after] = [line[i - 1], line[i + 1]];
    if (!before) return `M${n(point.x)} ${n(point.y)}`;
    return after ? `L${towards(point, before, round)}Q${n(point.x)} ${n(point.y)} ${towards(point, after, round)}` : `L${n(point.x)} ${n(point.y)}`;
  }).join('');
}

/** From a child up to its parents, and to the one of them who is meant. */
function legUp(tree: Tree, union: Union, child: string, parent?: string): Point[] {
  const joint = jointOf(tree, union);
  const own = tree.at.get(child)!;
  return [own, { x: own.x, y: joint.bar }, { x: joint.x, y: joint.bar }, { x: joint.x, y: joint.y }, ...(parent ? [tree.at.get(parent)!] : [])];
}

const roundOf = (tree: Tree) => tree.face * 0.22;

/** All ribbons of the tree. */
export function ribbonsOf(tree: Tree): string[] {
  return tree.unions.flatMap((union) => [
    ...(union.parents.length > 1 ? [bend(union.parents.map((id) => tree.at.get(id)!), 0)] : []),
    ...union.children.map((child) => bend(legUp(tree, union, child), roundOf(tree))),
  ]);
}

/** Beads where two people are joined. */
export const beadsOf = (tree: Tree): Point[] => tree.unions.filter(({ parents }) => parents.length > 1).map((union) => jointOf(tree, union));

/** The ribbon between two people who follow each other on a way: up, down, across to a sister, or to a partner. */
export function ribbonBetween(tree: Tree, from: string, to: string, over: readonly string[]): string {
  const { unions, at } = tree;
  const together = unions.find(({ children }) => children.includes(from) && children.includes(to));
  if (together) {
    const { bar } = jointOf(tree, together);
    const [a, b] = [at.get(from)!, at.get(to)!];
    return bend([a, { x: a.x, y: bar }, { x: b.x, y: bar }, b], roundOf(tree));
  }
  const points = [from, ...over, to].flatMap((id, i, way) => {
    const next = way[i + 1];
    if (next === undefined) return [];
    const up = unions.find(({ parents, children }) => children.includes(id) && parents.includes(next));
    if (up) return legUp(tree, up, id, next);
    const down = unions.find(({ parents, children }) => parents.includes(id) && children.includes(next));
    return down ? legUp(tree, down, next, id).toReversed() : [at.get(id)!, at.get(next)!];
  });
  return bend(points, roundOf(tree));
}
