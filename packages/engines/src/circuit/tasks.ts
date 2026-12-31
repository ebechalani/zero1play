// The boards with something missing. Each one is written down solved, in a few characters, and a
// round mirrors it, takes out what is loose and mixes in what is not needed.
import { createRng, type Rng } from '@zero1/core';
import type { TaskId } from './names.ts';
import { CONDUCTORS, endsOf, INSULATORS, isConsumer, SIDES, turned, type Cell, type Kind, type Part, type Placed, type Side } from './parts.ts';
import { simulate } from './solver.ts';

/** `bright`: like one lamp at one battery. `dim`: clearly less, but not dark. */
export type Want = 'on' | 'off' | 'bright' | 'dim';
/** One picture of the goal: with these switches closed, and without these lamps, it looks like this. */
export interface Case {
  closed: string[];
  out: string[];
  wants: Record<string, Want>;
}
export interface Task {
  id: TaskId;
  cols: number;
  rows: number;
  /** What lies on the board from the beginning and stays there. */
  fixed: Placed[];
  /** Fixed parts that can be turned with a tap. One of them lies the wrong way round. */
  turnable: string[];
  loose: Part[];
  /** Where loose parts may go. Null: on every free stud. */
  places: Cell[] | null;
  /** All cases have to come true with the same arrangement. */
  cases: Case[];
  /** One arrangement that does what the task asks. Others count as well. */
  solution: Placed[];
}

interface Draft {
  /** Rows of parts. `*` is loose, `!` can be turned. Letters are explained in `LETTERS`, the arrow points to the second end. */
  maps: string[];
  goal: Case[];
  /** Things on the shelf that do not help. `odd` is one that stops the current. */
  extras: (Kind | 'odd')[];
  /** Every free stud can be used. */
  open?: boolean;
}

const LETTERS: Record<string, Kind | 'thing'> = { A: 'lamp', B: 'lamp', C: 'lamp', S: 'switch', T: 'switch', P: 'push', M: 'motor', Z: 'buzzer', D: 'led', R: 'resistor', b: 'battery', c: 'battery', x: 'thing' };
const MARKS: Record<string, number> = { A: 0, B: 1, C: 2, S: 0, T: 1 };
const ARROWS = '→↓←↑';
const WIRE_SHAPES: Record<string, [Kind, Side]> = { '─': ['wire', 0], '│': ['wire', 1], '┌': ['corner', 0], '┐': ['corner', 1], '┘': ['corner', 2], '└': ['corner', 3], '┬': ['tee', 0], '┤': ['tee', 1], '┴': ['tee', 2], '├': ['tee', 3] };

const SIGNS: Record<string, Want> = { '+': 'on', '-': 'off', '*': 'bright', '~': 'dim' };
/** `when('S', 'A+ B-')`: with switch S closed, A shines and B does not. */
const when = (closed: string, wants: string, out = ''): Case => ({
  closed: [...closed],
  out: [...out],
  wants: Object.fromEntries(wants.split(' ').map((word) => [word[0], SIGNS[word[1]]])),
});

const DRAFTS: Record<TaskId, Draft> = {
  gap: {
    maps: ['┌ A→ ┐ / │* · │ / └ b→ ┘', '┌ ─ A→ ┐ / │ · · │ / └ b→ ─* ┘', '┌ A→ ─* ┐ / │ · · │ / └ b→ ─ ┘'],
    goal: [when('', 'A+')],
    extras: ['odd', 'odd'],
  },
  thing: {
    maps: ['┌ A→ ─ ┐ / │ · · │ / └ x→* b→ ┘', '┌ A→ ┐ / │ · x↓* / └ b→ ┘', '┌ x→* A→ ┐ / │ · · │ / └ ─ b→ ┘'],
    goal: [when('', 'A+')],
    extras: ['odd', 'odd'],
  },
  corner: {
    maps: ['┌ M→ ┐* / │ · │ / └ b→ ┘', '┌ ─ M→ ┐ / │ · · │ / └* b→ ─ ┘', '┌ Z→ ┐ / │ · │ / └ b→ ┘*'],
    goal: [],
    extras: ['wire', 'odd'],
  },
  source: {
    maps: ['┌ A→ ┐ / │ · │ / └ b→* ┘', '┌ M→ ─ ┐ / │ · · │ / └ ─ b→* ┘', '┌ ─ Z→ ┐ / │ · · │ / └ b→* ─ ┘'],
    goal: [],
    extras: ['spoon', 'odd'],
  },

  switch: {
    maps: ['┌ ─* A→ ┐ / │ · · │ / └ b→ S→* ┘', '┌ A→ ┐* / S↓* · │ / └ b→ ┘', '┌ ─ A→ ┐* / │ · · S↓* / └ b→ ─ ┘'],
    goal: [when('S', 'A+'), when('', 'A-')],
    extras: ['odd'],
  },
  bell: {
    maps: ['┌ Z→ ─* ┐ / │ · · │ / └ b→ P→* ┘', '┌* Z→ ┐ / P↓* · │ / └ b→ ┘', '┌ ─ Z→ ┐* / │ · · P↓* / └ ─ b→ ┘'],
    goal: [when('P', 'Z+'), when('', 'Z-')],
    extras: ['odd'],
  },
  row: {
    maps: ['┌ A→* B→* ┐ / │ · · │* / └ b→ ─ ┘', '┌ A→* ┐* / │ · B↓* / └ b→ ┘', '┌* A→* ─ ┐ / B↓* · · │ / └ b→ ─* ┘'],
    goal: [when('', 'A~ B~')],
    extras: ['odd'],
  },
  side: {
    maps: ['┌ A→* ┐ / ├* B→* ┤ / └ b→ ┘', '┌ A→ ┐ / ├* B→* ┤* / └ b→ ┘', '┌ A→* ─ ┐ / ├* B→ ─* ┤ / └ b→ ─ ┘'],
    goal: [when('', 'A* B*')],
    extras: ['wire'],
  },
  flip: {
    maps: ['┌ ─ A→ ┐ / │ · · │ / └ b→! c→! ┘', '┌ A→ ┐ / b↑! · │ / └ c←! ┘', '┌ b→! ┐ / A↓ · │ / └ c←! ┘'],
    goal: [when('', 'A*')],
    extras: [],
  },
  arrow: {
    maps: ['┌ D←! ┐ / │ · │ / └ b→! ┘', '┌ ─ D←! ┐ / │ · · │ / └ b→! ─ ┘', '┌ A→ ┐ / D↓! · │ / └ b→! ┘'],
    goal: [when('', 'D+')],
    extras: [],
  },

  both: {
    maps: ['┌ S→* T→* ┐* / │ · · A↓ / └ b→ ─ ┘', '┌ A→ T→* ┐ / S↓* · · │* / └ b→ ─ ┘', '┌* A→ ┐ / S↓* · T↓* / │* · │ / └ b→ ┘'],
    goal: [when('ST', 'A+'), when('S', 'A-'), when('T', 'A-')],
    extras: ['tee'],
    open: true,
  },
  either: {
    maps: ['┌ S→* ┬* ┐ / ├* T→* ┘* A↓ / └ b→ ─ ┘', '┌ A→ ┬* ┐* / │ · S↓* T↓* / └ b→ ┴* ┘*'],
    goal: [when('S', 'A+'), when('T', 'A+'), when('', 'A-')],
    extras: ['wire'],
    open: true,
  },
  fan: {
    maps: ['┌ S→* M→ ┐ / ├* A→ ─* ┤* / └ b→ ─ ┘', '┌ A→ ─* ┐ / ├* M→* S→* ┤* / └ b→ ─ ┘'],
    goal: [when('S', 'M+ A+'), when('', 'M- A+')],
    extras: ['corner'],
    open: true,
  },
  main: {
    maps: ['┌ A→ ─* ┐ / ├* B→* ─* ┤ / └ b→ S→* ┘', '┌ A→* ┐ / ├* B→* ┤* / │ · S↓* / └ b→ ┘'],
    goal: [when('S', 'A+ B+'), when('', 'A- B-')],
    extras: ['corner'],
    open: true,
  },
  own: {
    maps: ['┌ S→* A→ ┐ / ├* T→* B→ ┤* / └ b→ ─ ┘', '┌ A→* S→* ┐ / ├* B→ T→* ┤ / └ ─ b→ ┘'],
    goal: [when('S', 'A+ B-'), when('T', 'A- B+')],
    extras: ['wire'],
    open: true,
  },
  stays: {
    maps: ['┌ A→* ─* ┐ / ├* B→* ─* ┤* / └ b→ ─ ┘', '┌* A→* ┐ / ├* B→* ┤* / │ · │ / └ b→ ┘'],
    goal: [when('', 'A+ B+'), when('', 'A+', 'B'), when('', 'B+', 'A')],
    extras: ['corner'],
    open: true,
  },
  equal: {
    maps: ['┌ A→ ┐ / ├* B→* ┤* / ├* C→* ┤* / └ b→ ┘', '┌ ┬* ┬* ┐ / b↑ A↓* B↓* C↓ / └ ┴* ┴ ┘'],
    goal: [when('', 'A* B* C*')],
    extras: ['corner'],
    open: true,
  },
  soft: {
    maps: ['┌ A→* ─* ┐ / ├* B→ ─ ┤* / └ b→ R→* ┘', '┌ A→* ┐ / ├* B→* ┤* / │ · R↓* / └ b→ ┘'],
    goal: [when('', 'A~ B~'), when('', 'A+', 'B'), when('', 'B+', 'A')],
    extras: ['corner'],
    open: true,
  },
};

/** The same round always gives the same board. */
export function buildTask(id: TaskId, seed: number): Task {
  const rng = createRng(seed);
  const { maps, goal, extras, open = false } = DRAFTS[id];
  const { cols, rows, cells } = read(rng.pick(maps), rng);
  const flip = { x: rng.next() < 0.5, y: rng.next() < 0.5 };
  const solution = cells.map(({ part }) => mirror(part, { cols, rows }, flip));
  const looseIds = cells.flatMap(({ part, isLoose }) => (isLoose ? part.id : []));
  const turnable = cells.flatMap(({ part, isTurnable }) => (isTurnable ? part.id : []));
  const wrong = turnable.length > 0 ? rng.pick(turnable) : null;
  const odd = rng.sample(INSULATORS, 2);
  const others = extras.map((kind, i): Part => (kind === 'odd' ? { id: `odd${i}`, kind: odd[i] ?? odd[0], rot: 0 } : { id: `more${i}`, kind, rot: 0 }));
  return {
    id, cols, rows, turnable, solution,
    fixed: solution.flatMap((part) => (looseIds.includes(part.id) ? [] : part.id === wrong ? { ...part, rot: turned(part.rot, 2) } : part)),
    loose: rng.shuffle([...solution.flatMap(({ x: _x, y: _y, ...part }) => (looseIds.includes(part.id) ? { ...part, rot: 0 as Side } : [])), ...others]),
    places: open ? null : solution.filter((part) => looseIds.includes(part.id)).map(({ x, y }) => ({ x, y })),
    // Where only one thing can come to life, it has to.
    cases: goal.length > 0 ? goal : [{ closed: [], out: [], wants: { [solution.find(({ kind }) => isConsumer(kind))!.id]: 'on' } }],
  };
}

interface Entry {
  part: Placed;
  isLoose: boolean;
  isTurnable: boolean;
}
function read(map: string, rng: Rng): { cols: number; rows: number; cells: Entry[] } {
  const lines = map.split(' / ').map((line) => line.split(' '));
  const all = lines.flat().map((word) => word[0]);
  /** A mark is only needed where there are two of a kind. */
  const needsMark = (letter: string) => MARKS[letter] !== undefined && all.some((other) => other !== letter && MARKS[other] !== undefined && LETTERS[other] === LETTERS[letter]);
  const cells = lines.flatMap((line, y) =>
    line.flatMap((word, x): Entry[] => {
      const [sign, arrow] = word;
      if (sign === '·') return [];
      const flags = { isLoose: word.endsWith('*'), isTurnable: word.endsWith('!') };
      const shape = WIRE_SHAPES[sign];
      if (shape) return [{ part: { id: `w${x}${y}`, kind: shape[0], rot: shape[1], x, y }, ...flags }];
      const kind = LETTERS[sign] === 'thing' ? rng.pick(CONDUCTORS) : (LETTERS[sign] as Kind);
      return [{ part: { id: sign, kind, rot: ARROWS.indexOf(arrow) as Side, x, y, ...(needsMark(sign) && { mark: MARKS[sign] }) }, ...flags }];
    }),
  );
  return { cols: lines[0].length, rows: lines.length, cells };
}

/** The same circuit in a mirror. */
function mirror(part: Placed, { cols, rows }: { cols: number; rows: number }, flip: { x: boolean; y: boolean }): Placed {
  const seen = (side: Side): Side => ((flip.x && side % 2 === 0) || (flip.y && side % 2 === 1) ? turned(side, 2) : side);
  const wanted = endsOf(part).map(seen);
  // Of a part with two different ends the order counts, of a wire only where it goes.
  const isSame = (ends: Side[]) => (part.kind === 'tee' || part.kind === 'corner' ? [...ends].sort().join() === [...wanted].sort().join() : ends.join() === wanted.join());
  const rot = SIDES.find((rot) => isSame(endsOf({ kind: part.kind, rot })))!;
  return { ...part, rot, x: flip.x ? cols - 1 - part.x : part.x, y: flip.y ? rows - 1 - part.y : part.y };
}

/** Whether one picture of the goal is true for this board. */
export function holds(parts: readonly Placed[], { closed, out, wants }: Case): boolean {
  const { readings, shorted } = simulate(parts, { closed, out });
  return (
    shorted.length === 0 &&
    Object.entries(wants).every(([id, want]) => {
      const reading = readings.get(id);
      if (!reading) return false;
      const { power } = reading;
      return want === 'off' ? power === 0 : want === 'bright' ? power > 0.8 : want === 'dim' ? power > 0 && power < 0.6 : power > 0;
    })
  );
}
export const isSolved = (parts: readonly Placed[], cases: readonly Case[]) => cases.every((each) => holds(parts, each));
