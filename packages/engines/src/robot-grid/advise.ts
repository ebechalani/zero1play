// Looks at a program and says what a friend beside the child would say. Pure functions.
import type { RobotRound } from './logic.ts';
import { count, edit, isRing, places, TIMES, toBlocks, type Bead, type Edit, type NewBead, type Place, type Ring } from './program.ts';
import { countBlocks, runProgram, solve, solveWithRepeats, type Block, type Cell, type Command, type RobotMap } from './world.ts';

export type Advice =
  /** The program is right. */
  | { kind: 'play' }
  /** This bead does not help. Another one belongs there, or none at all. */
  | { kind: 'bead'; id: string; instead: Command | null }
  /** The number on this ring is not right yet. */
  | { kind: 'times'; id: string }
  /** Something is missing at this place. From there the way goes on like that. */
  | { kind: 'next'; place: Place; command: NewBead; way: Cell[] };

type Task = Pick<RobotRound, 'map' | 'control' | 'commands' | 'repeat' | 'maxBlocks'>;

/** Whoever does what it says, again and again, always reaches the goal, and the string is always long enough. */
export function advise(round: Task, program: readonly Bead[]): Advice {
  if (runProgram(round.map, toBlocks(program)).success) return { kind: 'play' };
  return repair(round, program) ?? goOn(round, program);
}

/** More of the way would be the whole answer. */
const STRETCH = 4;
/** The tiles until the way turns. */
function stretch(from: Cell, steps: readonly Cell[]): Cell[] {
  const way: Cell[] = [];
  let [last, move] = [from, ''];
  for (const { x, y } of steps) {
    if (x === last.x && y === last.y) continue;
    const now = `${x - last.x},${y - last.y}`;
    if ((move && now !== move) || way.length === STRETCH) break;
    way.push({ x, y });
    [last, move] = [{ x, y }, now];
  }
  return way;
}

/** Finds one single change after which the whole program works. In a program with one mistake, that is the mistake. */
function repair({ map, commands, maxBlocks }: Task, program: readonly Bead[]): Advice | null {
  const after = (change: Edit) => {
    const run = runProgram(map, toBlocks(edit({ program, into: null, past: [] }, change, maxBlocks).program));
    return run.success ? run : null;
  };
  const beads = program.flatMap((bead): Bead[] => (isRing(bead) ? [bead, ...bead.body] : [bead]));
  for (const { id } of beads.filter(isRing)) {
    for (let times = TIMES.min; times <= TIMES.max; times++) if (after({ type: 'times', id, times })) return { kind: 'times', id };
  }
  for (const { id } of beads.filter((bead) => !isRing(bead))) {
    for (const command of commands) if (after({ type: 'replace', id, bead: { id, type: command } })) return { kind: 'bead', id, instead: command };
  }
  // In a row of equal beads the new one goes to the end.
  for (const place of places(program).reverse()) {
    const path = (place.ring === null ? [place.index] : [program.findIndex(({ id }) => id === place.ring), place.index]).join();
    for (const command of commands) {
      const steps = after({ type: 'add', bead: { id: 'missing', type: command }, place })?.steps;
      if (!steps) continue;
      const first = steps.findIndex((step) => step.path.join() === path);
      return { kind: 'next', place, command, way: stretch(steps[first - 1] ?? map.start, steps.slice(first)) };
    }
  }
  const spare = beads.find(({ id }) => after({ type: 'remove', id }));
  return spare ? { kind: 'bead', id: spare.id, instead: null } : null;
}

/** The world after some good beads, and the shortest way that is left. */
interface Stand {
  map: RobotMap;
  way: Command[];
}

/** Keeps every bead that brings the robot closer, plans the rest of the way, and points at the first difference. */
function goOn({ map, control, repeat, maxBlocks }: Task, program: readonly Bead[]): Advice {
  const written = new Map<Stand, Block[]>();
  /** What is left to do, as a program. */
  const write = (stand: Stand): Block[] => {
    const program = written.get(stand) ?? (repeat ? solveWithRepeats(stand.map, control)! : stand.way.map((type) => ({ type })));
    written.set(stand, program);
    return program;
  };
  /** Null when one of the commands does not bring the robot closer. */
  const follow = (stand: Stand, commands: readonly Command[]): Stand | null => {
    for (const command of commands) {
      // It has arrived, so the rest does not run any more.
      if (stand.way.length === 0) break;
      const [step] = runProgram(stand.map, [{ type: command }]).steps;
      if (step.bump) return null;
      const next = { ...stand.map, start: { x: step.x, y: step.y, dir: step.dir }, items: stand.map.items.filter((_, i) => i !== step.item) };
      const way = command === stand.way[0] ? stand.way.slice(1) : solve(next, control);
      if (!way || way.length >= stand.way.length) return null;
      stand = { map: next, way };
    }
    return stand;
  };
  /** Of the program that is wanted from here on, `done` steps are there already. */
  const next = (stand: Stand, done: number, place: Place, command: NewBead): Advice => {
    // Beads that are left over from another idea may take up all the places.
    if (count(program) >= maxBlocks) return { kind: 'bead', id: program.at(-1)!.id, instead: null };
    const { steps } = runProgram(stand.map, write(stand));
    return { kind: 'next', place, command, way: stretch(steps[done - 1] ?? stand.map.start, steps.slice(done)) };
  };
  /** What turns a ring into the one that belongs there. */
  const fill = (stand: Stand, ring: Ring, wanted: Command[]): Advice => {
    const body = ring.body.map(({ type }) => type);
    const odd = body.findIndex((type, i) => type !== wanted[i]);
    if (odd >= 0) return { kind: 'bead', id: ring.body[odd].id, instead: wanted[odd] ?? null };
    if (body.length < wanted.length) return next(stand, body.length, { ring: ring.id, index: body.length }, wanted[body.length]);
    return { kind: 'times', id: ring.id };
  };
  const bodyOf = (block: Block) => (block.type === 'repeat' ? block.body.map(({ type }) => type as Command) : null);

  const stands: Stand[] = [{ map, way: solve(map, control) ?? [] }];
  for (const bead of program) {
    const body = isRing(bead) ? bead.body.map(({ type }) => type) : [bead.type];
    const stand = body.length > 0 && follow(stands.at(-1)!, isRing(bead) ? Array.from({ length: bead.times }, () => body).flat() : body);
    if (!stand) break;
    stands.push(stand);
  }

  const last = program.at(-1);
  if (isRing(last) && stands.length > program.length) {
    // Everything in this ring is good, but perhaps somebody is still filling it.
    const [wanted] = write(stands.at(-2)!);
    const inside = bodyOf(wanted);
    if (wanted.type === 'repeat' && inside && last.body.every(({ type }, i) => type === inside[i])) {
      if (last.body.length < inside.length || last.times < wanted.times) return fill(stands.at(-2)!, last, inside);
    } else if (last.times < TIMES.max && follow(stands.at(-1)!, last.body.map(({ type }) => type))) return { kind: 'times', id: last.id };
  }

  let kept = stands.length - 1;
  while (kept > 0 && count(program.slice(0, kept)) + countBlocks(write(stands[kept])) > maxBlocks) kept--;
  const [stand, bead] = [stands[kept], program[kept]];
  const [wanted] = write(stand);
  if (!bead) return next(stand, 0, { ring: null, index: kept }, wanted.type);
  const inside = bodyOf(wanted);
  if (isRing(bead) && inside) return fill(stand, bead, inside);
  return { kind: 'bead', id: bead.id, instead: isRing(bead) || wanted.type === 'repeat' ? null : wanted.type };
}
