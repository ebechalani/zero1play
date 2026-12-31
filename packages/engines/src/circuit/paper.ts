// Circuits for pencil and paper. Everything comes from the rounds, and the solver knows the answers.
import { createRng } from '@zero1/core';
import type { LightRound } from './logic.ts';
import { INSULATORS, isConsumer, isSwitch, isWire, turned, type Placed } from './parts.ts';
import { simulate } from './solver.ts';
import { buildTask, type Task } from './tasks.ts';

export interface ShineExercise {
  cols: number;
  rows: number;
  parts: Placed[];
  closed: string[];
  /** The lamps that shine. */
  lit: string[];
}

/** Paper hums and turns badly, so a buzzer and a fan become lamps. */
const asLamp = (part: Placed): Placed => (part.kind === 'motor' || part.kind === 'buzzer' ? { ...part, kind: 'lamp' } : part);

/** A finished circuit, or one with a mistake: a gap, a straw instead of a wire, a battery that lies the wrong way round. */
export function shineExercise({ task: id, seed }: LightRound, isBroken: boolean): ShineExercise {
  const { cols, rows, solution, cases } = buildTask(id, seed);
  const rng = createRng(seed);
  const parts = solution.map(asLamp);
  // The switches as in one picture of the goal. In a circuit that works, something shines.
  const working = cases.filter(({ wants }) => Object.values(wants).some((want) => want !== 'off'));
  const { closed } = rng.pick(working);
  const show = (parts: Placed[], closed: string[]): ShineExercise => {
    const { readings } = simulate(parts, { closed });
    return { cols, rows, parts, closed, lit: parts.filter((part) => isConsumer(part.kind) && readings.get(part.id)!.power > 0).map((part) => part.id) };
  };
  const right = show(parts, closed);
  if (!isBroken) return right;
  const broken = rng.shuffle([
    ...parts.filter(({ kind }) => isWire(kind)).map((wire) => show(parts.filter((part) => part !== wire), closed)),
    ...parts.filter(({ kind }) => kind === 'wire').map((wire) => show(parts.map((part) => (part === wire ? { ...part, kind: rng.pick(INSULATORS) } : part)), closed)),
    ...parts.filter(({ kind }) => isSwitch(kind)).map(({ id }) => show(parts, closed.filter((other) => other !== id))),
    ...(parts.filter(({ kind }) => kind === 'battery').length > 1 || parts.some(({ kind }) => kind === 'led') ? parts.filter(({ kind }) => kind === 'battery').map((battery) => show(parts.map((part) => (part === battery ? { ...part, rot: turned(part.rot, 2) } : part)), closed)) : []),
  ]);
  return broken.find(({ lit }) => lit.length < right.lit.length) ?? right;
}

/** Six circuits fill a page, and half of them work. A short game gives the same tasks again, in another shape. */
export function shinePage(rounds: readonly LightRound[]): ShineExercise[] {
  const broken = createRng(rounds[0].seed).shuffle([true, true, true, false, false, false]);
  return broken.map((isBroken, i) => {
    const round = rounds[i % rounds.length];
    return shineExercise({ ...round, seed: round.seed + Math.floor(i / rounds.length) }, isBroken);
  });
}

export interface GapExercise {
  round: LightRound;
  task: Task;
  /** The solution is drawn here. */
  drawn: Placed[];
  /** What is shown beside the board. */
  parts: Task['loose'];
}

/** What has to be drawn into the gaps. Circuits in which something is only turned are no use on paper. */
export function gapExercise(round: LightRound): GapExercise | null {
  const task = buildTask(round.task, round.seed);
  const drawn = task.solution.filter(({ id }) => task.loose.some((part) => part.id === id));
  if (drawn.length === 0) return null;
  const isChoice = task.places?.length === 1;
  return { round, task, drawn, parts: isChoice ? task.loose : task.loose.filter(({ id }) => drawn.some((part) => part.id === id)) };
}
