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
  return { cols, rows: rows.length, x, unions };
}

/* ---------- Pixels ---------- */

export interface Point {
  x: number;
  y: number;
}

export interface Tree {
  width: number;
  height: number;
  /** Diameter of a face. */
  face: number;
  /** Height of a name, half of which lies on the face. */
  label: number;
  /** How wide a name may be. */
  room: number;
  at: ReadonlyMap<string, Point>;
  unions: Union[];
}

const BIGGEST = 168;
/** Half of a name hangs below the face, and a ribbon passes between that and the next face. */
const LABEL = 0.24;

export const labelFor = (face: number) => Math.max(17, face * LABEL);

/** The biggest tree that fits into a box. */
export function growTree({ cols, rows, x, unions }: Seats, box: { width: number; height: number }, biggest = BIGGEST): Tree {
  const width = Math.min(box.width, cols * biggest * 1.5);
  const step = width / cols;
  const high = box.height / rows;
  const fromHeight = Math.min((high * 1) / (1 + LABEL / 2 + 0.2), high - 17 / 2 - 8);
  const face = Math.floor(Math.min(biggest, step - Math.max(5, step * 0.09), fromHeight));
  const label = labelFor(face);
  const height = Math.min(box.height, rows * face * 1.75);
  const rise = height / rows;
  // The last name needs its half below the last face.
  const at = new Map([...x].map(([id, place]) => [id, { x: (place + 0.5) * step, y: 0 }]));
  return { width, height, face, label, room: step - 4, at, unions, ...{ rise } } as Tree & { rise: number };
}
