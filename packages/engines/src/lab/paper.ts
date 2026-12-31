// What is asked on paper. Pure, so that a test can look at it.
import { lockMachine, type LockState, type Way } from './lock.ts';
import { guideOf } from './machine.ts';
import type { LabRound } from './logic.ts';

/** What a child names in the picture of the water cycle, in the order of the journey. */
export const LABELS = ['sea', 'vapour', 'cloud', 'rain', 'river', 'tower', 'house', 'works'] as const;
export type Label = (typeof LABELS)[number];

/** The same mixed order on every sheet, so that the teacher's copy fits to the child's. No step stays in its place. */
const MIXED = [5, 2, 0, 6, 7, 1, 3, 4];
export const mixed = (count: number) => MIXED.filter((i) => i < count);

/** The journey in sentences: names of news. */
export const waterSteps = (isCold: boolean): string[] => ['rise', 'overPeak', ...(isCold ? ['snow', 'melt'] : ['rainPeak']), 'pump', 'shower', 'clean'];

export interface LockStep {
  news: string;
  state: LockState;
}

/** A boat goes through one chamber: what happens, and what it looks like then. */
export function lockSteps(way: Way): LockStep[] {
  const machine = lockMachine({ full: [way === 'down'], gates: [false, false], boats: [way] });
  const steps: LockStep[] = [];
  let state = machine.start;
  for (const action of guideOf(machine).way(state)) {
    const next = machine.act(state, action);
    state = next.state;
    steps.push({ news: next.news, state });
  }
  return steps;
}

/** The ways the boats of a game take, each of them once. */
export const waysOf = (rounds: readonly LabRound[]): Way[] => [...new Set(rounds.flatMap((round) => (round.scene === 'lock' ? round.boats : [])))];
