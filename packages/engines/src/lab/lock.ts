// A canal lock. Water only flows down, and a gate only opens when the water is equal on both sides.
//
// Basin 0 is the canal below, the chambers follow, and the last basin is the canal above. Gate `i` and
// the small sluice `i` lie between the basins `i` and `i + 1`. A chamber is as high as the basin
// before it when it is empty, and as high as the one behind it when it is full.
import type { Answer, Machine, Step } from './machine.ts';

export type Way = 'up' | 'down';

export interface LockRound {
  scene: 'lock';
  task: LockTask;
  guide: boolean;
  full: boolean[];
  gates: boolean[];
  boats: Way[];
}

export interface LockState {
  full: boolean[];
  gates: boolean[];
  /** The basin in which each boat floats. */
  boats: number[];
}

type Plan = Pick<LockRound, 'full' | 'gates' | 'boats'>;
export const LOCK_TASKS = ['up', 'down', 'full', 'empty', 'open', 'stairs', 'meet', 'stairs-down', 'stairs-meet'] as const;
export type LockTask = (typeof LOCK_TASKS)[number];

const SHUT = [false, false];
const ALL_SHUT = [false, false, false];
export const LOCK_PLANS: Record<LockTask, Plan[]> = {
  up: [{ full: [false], gates: SHUT, boats: ['up'] }],
  down: [{ full: [true], gates: SHUT, boats: ['down'] }],
  full: [{ full: [true], gates: SHUT, boats: ['up'] }],
  empty: [{ full: [false], gates: SHUT, boats: ['down'] }],
  open: [
    { full: [true], gates: [false, true], boats: ['up'] },
    { full: [false], gates: [true, false], boats: ['down'] },
  ],
  stairs: [
    { full: [false, false], gates: ALL_SHUT, boats: ['up'] },
    { full: [true, true], gates: ALL_SHUT, boats: ['up'] },
  ],
  meet: [
    { full: [false], gates: SHUT, boats: ['up', 'down'] },
    { full: [true], gates: [false, true], boats: ['up', 'down'] },
  ],
  'stairs-down': [
    { full: [true, false], gates: ALL_SHUT, boats: ['down'] },
    { full: [false, false], gates: [true, false, false], boats: ['down'] },
  ],
  'stairs-meet': [
    { full: [false, true], gates: ALL_SHUT, boats: ['up', 'down'] },
    { full: [true, false], gates: [false, true, false], boats: ['up', 'down'] },
  ],
};

/** Steps of water above the lower canal. */
export function heightOf(full: boolean[], basin: number): number {
  if (basin === 0) return 0;
  return basin > full.length ? full.length : basin - 1 + (full[basin - 1] ? 1 : 0);
}

const change = <T>(list: T[], at: number, value: T) => list.map((old, i) => (i === at ? value : old));

export function lockMachine({ full, gates, boats: ways }: Plan): Machine<LockState> {
  const top = full.length + 1;
  const goal = (boat: number) => (ways[boat] === 'up' ? top : 0);
  const isChamber = (basin: number) => basin > 0 && basin < top;
  const act = (state: LockState, action: string): Step<LockState> => {
    const step = (patch: Partial<LockState>, answer: Answer, news: string) => ({ state: { ...state, ...patch }, answer, news });
    const [kind, name] = action.split('-');
    const at = Number(name);
    if (kind === 'gate') {
      if (state.gates[at]) return step({ gates: change(state.gates, at, false) }, 'did', 'shut');
      if (heightOf(state.full, at) !== heightOf(state.full, at + 1)) return step({}, 'no', 'pressure');
      return step({ gates: change(state.gates, at, true) }, 'did', 'equal');
    }
    if (kind === 'sluice') {
      const [low, high] = [heightOf(state.full, at), heightOf(state.full, at + 1)];
      if (low === high) return step({}, 'no', 'still');
      if ((isChamber(at) && state.gates[at - 1]) || (isChamber(at + 1) && state.gates[at + 1])) return step({}, 'no', 'through');
      if (isChamber(at + 1) && !state.full[at]) return step({}, 'no', 'nothing');
      if (isChamber(at) && state.full[at - 1]) return step({}, 'no', 'brim');
      const next = [...state.full];
      if (isChamber(at + 1)) next[at] = false;
      if (isChamber(at)) next[at - 1] = true;
      const carries = state.boats.find((basin) => basin === at || basin === at + 1);
      const inside = carries !== undefined && isChamber(carries);
      return step({ full: next }, 'did', inside ? (carries === at ? 'rises' : 'sinks') : isChamber(at) ? 'fills' : 'drains');
    }
    const [basin, isUp] = [state.boats[at], ways[at] === 'up'];
    const to = isUp ? basin + 1 : basin - 1;
    if (!state.gates[isUp ? basin : basin - 1]) return step({}, 'no', 'closed');
    if (!isChamber(basin) && state.boats.some((other, i) => i !== at && isChamber(other))) return step({}, 'no', 'taken');
    return step({ boats: change(state.boats, at, to) }, 'did', isChamber(to) ? 'inside' : isUp ? 'top' : 'bottom');
  };
  return {
    start: { full, gates, boats: ways.map((way) => (way === 'up' ? 0 : top)) },
    actions: (state) => [
      ...state.boats.flatMap((basin, i) => (basin === goal(i) ? [] : [`boat-${i}`])),
      ...state.gates.flatMap((_, i) => [`gate-${i}`, `sluice-${i}`]),
    ],
    act,
    isDone: ({ boats }) => boats.every((basin, i) => basin === goal(i)),
    key: ({ full, gates, boats }) => `${[full, gates].map((list) => list.map(Number).join('')).join(' ')} ${boats.join()}`,
  };
}
