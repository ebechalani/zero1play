import { createRng, EMPTY_CATALOG, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { ENERGY_TASKS, energyMachine, madeIn, MOST_SUNS, usedIn, type EnergyRound } from './energy.ts';
import { heightOf, LOCK_PLANS, lockMachine, type LockState } from './lock.ts';
import { lab, type LabRound, type SceneId } from './logic.ts';
import { guideOf, type Machine } from './machine.ts';
import { lockPlaces } from './lockPlaces.ts';
import { LABELS, lockSteps, mixed, waterSteps } from './paper.ts';
import { roomOf } from './screen.ts';
import { WORDS } from './strings.ts';
import { WATER_PLANS, waterMachine } from './water.ts';

const context = (difficulty: Difficulty, seed: number, rounds: number | null = null): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
  rules: { rounds, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const LEVELS = [1, 2, 3] as const;
const plan = (scene: SceneId, level: Difficulty, seed = 1, rounds: number | null = null) => lab.plan(lab.createConfig({ resources: [], catalog: EMPTY_CATALOG, preset: { scene } }), context(level, seed, rounds));
const machineOf = (round: LabRound): Machine<any> => (round.scene === 'water' ? waterMachine(round) : round.scene === 'lock' ? lockMachine(round) : energyMachine(round));

/** Calls `see` for every state that can be reached, also after the goal, and returns how many there are. */
function visit<State>(machine: Machine<State>, see: (state: State) => void): number {
  const known = new Set([machine.key(machine.start)]);
  let open = [machine.start];
  while (open.length > 0) {
    const found: State[] = [];
    for (const state of open) {
      see(state);
      if (machine.isDone(state)) continue;
      for (const action of machine.actions(state)) {
        const step = machine.act(state, action);
        const key = machine.key(step.state);
        // What is refused, or already there, leaves everything as it was.
        if (step.answer !== 'did') expect(step.state).toEqual(state);
        if (known.has(key)) continue;
        known.add(key);
        found.push(step.state);
      }
    }
    open = found;
  }
  return known.size;
}

const energyRounds = (): EnergyRound[] => {
  const config = lab.createConfig({ resources: [], catalog: EMPTY_CATALOG, preset: { scene: 'energy', levels: { 1: { energy: [...ENERGY_TASKS], rounds: 9 } } } });
  const rounds = new Map<string, EnergyRound>();
  for (let seed = 1; seed <= 60; seed++) for (const round of lab.plan(config, context(1, seed)) as EnergyRound[]) rounds.set(JSON.stringify(round), round);
  return [...rounds.values()];
};

describe('every world can be brought to its goal from everywhere', () => {
  const check = (machine: Machine<any>) => {
    const guide = guideOf(machine);
    expect(machine.isDone(machine.start)).toBe(false);
    visit(machine, (state) => {
      expect(guide.distance(state)).toBeLessThan(Infinity);
      const next = guide.next(state);
      if (machine.isDone(state)) return expect(next).toBeNull();
      const step = machine.act(state, next!);
      expect(step.answer).toBe('did');
      expect(guide.distance(step.state)).toBe(guide.distance(state) - 1);
    });
    return guide.way(machine.start).length;
  };
  it('water', () => {
    for (const plan of Object.values(WATER_PLANS).flat()) expect(check(waterMachine(plan))).toBeGreaterThan(2);
  });
  it('lock', () => {
    for (const plan of Object.values(LOCK_PLANS).flat()) expect(check(lockMachine(plan))).toBeGreaterThan(5);
  });
  it('energy, with all its numbers', () => {
    for (const round of energyRounds()) expect(check(energyMachine(round))).toBeGreaterThan(1);
  });
  it('gets harder from level to level', () => {
    for (const scene of ['water', 'lock', 'energy'] as const) {
      const steps = LEVELS.map((level) => plan(scene, level, 3).reduce((sum, round) => sum + guideOf(machineOf(round)).way(machineOf(round).start).length, 0));
      expect(steps[0], scene).toBeLessThanOrEqual(steps[1]);
      expect(steps[1], scene).toBeLessThan(steps[2]);
    }
  });
});

describe('nothing happens that cannot happen', () => {
  it('water only comes from where it is', () => {
    for (const plan of Object.values(WATER_PLANS).flat()) {
      const machine = waterMachine(plan);
      visit(machine, (state) => {
        const ok = (action: string) => machine.act(state, action).answer === 'did';
        expect(ok('pump')).toBe(state.drop === 'lake');
        expect(ok('shower')).toBe(state.drop === 'tower');
        expect(ok('works')).toBe(state.drop === 'drain');
        // Used water never goes back to the sea before it is clean.
        if (state.drop === 'drain') for (const action of machine.actions(state)) if (ok(action) && action !== 'works') expect(machine.act(state, action).state.drop).toBe('drain');
        // Snow only lies where it is cold.
        if (state.drop === 'snow') expect(plan.cold).toBe(true);
      });
    }
  });
  it('a gate only opens when the water is equal, and water only flows down', () => {
    for (const plan of Object.values(LOCK_PLANS).flat()) {
      const machine = lockMachine(plan);
      visit(machine, (state: LockState) => {
        const height = (basin: number, { full } = state) => heightOf(full, basin);
        state.gates.forEach((isOpen, i) => {
          if (isOpen) expect(height(i)).toBe(height(i + 1));
        });
        // Never a way for the water from the top to the bottom.
        expect(state.gates.every(Boolean)).toBe(false);
        for (const action of machine.actions(state)) {
          const step = machine.act(state, action);
          if (step.answer !== 'did' || !action.startsWith('sluice')) continue;
          const at = Number(action.split('-')[1]);
          expect(height(at)).toBeLessThan(height(at + 1));
          expect(height(at, step.state)).toBe(height(at + 1, step.state));
        }
        // Two boats never share a chamber.
        const inside = state.boats.filter((basin) => basin > 0 && basin <= state.full.length);
        expect(inside.length).toBeLessThan(2);
      });
    }
  });
  it('a boat only leaves a basin through an open gate', () => {
    for (const plan of Object.values(LOCK_PLANS).flat()) {
      const machine = lockMachine(plan);
      visit(machine, (state) => {
        state.boats.forEach((basin, i) => {
          const gate = plan.boats[i] === 'up' ? basin : basin - 1;
          if (machine.actions(state).includes(`boat-${i}`) && !state.gates[gate]) expect(machine.act(state, `boat-${i}`)).toMatchObject({ answer: 'no', news: 'closed' });
        });
      });
    }
  });
  it('energy used is never more than energy made, and everything fits on the board', () => {
    for (const round of energyRounds()) {
      visit(energyMachine(round), (state) => {
        expect(usedIn(round, state)).toBeLessThanOrEqual(madeIn(round, state));
        expect(madeIn(round, state)).toBeLessThanOrEqual(MOST_SUNS);
        if (state.lit.some(Boolean)) expect(state.line).toBe(true);
      });
    }
  });
  it('at the goal every house has light and nothing is wasted', () => {
    for (const round of energyRounds()) {
      const machine = energyMachine(round);
      const guide = guideOf(machine);
      const end = guide.way(machine.start).reduce((state, action) => machine.act(state, action).state, machine.start);
      expect(end.lit.every(Boolean)).toBe(true);
      expect(madeIn(round, end)).toBe(usedIn(round, end));
    }
  });
  it('the last tasks cannot be solved without the battery', () => {
    for (const round of energyRounds().filter(({ task }) => task === 'store' || task === 'whole-day' || task === 'calm')) {
      const machine = energyMachine({ ...round, battery: false, start: { ...round.start, battery: 'empty' } });
      expect(guideOf(machine).distance(machine.start), round.task).toBe(Infinity);
    }
  });
});

describe('rounds', () => {
  it('repeats the tasks when there are more rounds, and uses the usual ones when nothing is ticked', () => {
    expect(plan('lock', 1, 1, 7)).toHaveLength(7);
    const config = lab.createConfig({ resources: [], catalog: EMPTY_CATALOG, preset: { scene: 'water', levels: { 1: { water: [] } } } });
    expect(lab.plan(config, context(1, 1)).map(({ task }) => task)).toEqual(['flowers', 'journey', 'frost']);
  });
  it('a task that comes back begins in another way', () => {
    const [first, , , , again] = plan('water', 3, 5, 5);
    expect(again.task).toBe(first.task);
    expect(again).not.toEqual(first);
  });
});

describe('paper', () => {
  it('mixes the steps so that none stays in its place', () => {
    for (const count of [waterSteps(false).length, waterSteps(true).length, lockSteps('up').length, lockSteps('down').length, LABELS.length]) {
      expect(mixed(count).toSorted((a, b) => a - b)).toEqual(Array.from({ length: count }, (_, i) => i));
      expect(mixed(count).filter((step, i) => step === i)).toEqual([]);
    }
  });
  it('shows a different picture and has words for every step', () => {
    for (const way of ['up', 'down'] as const) {
      const steps = lockSteps(way);
      expect(new Set(steps.map(({ state }) => JSON.stringify(state))).size).toBe(steps.length);
      for (const { news } of steps) expect(WORDS.lock.news[news]).toBeDefined();
    }
    for (const news of [...waterSteps(true), ...waterSteps(false)]) expect(WORDS.water.news[news]).toBeDefined();
  });
});

describe('the lock fits every window', () => {
  it('leaves room for the knobs above and the wheels below', () => {
    for (const [width, height] of [[326, 250], [340, 380], [560, 220], [1000, 560], [1500, 850], [700, 700], [360, 700]]) {
      for (const chambers of [1, 2]) {
        const room = roomOf({ width, height });
        const places = lockPlaces(room, chambers);
        for (let i = 0; i <= chambers; i++) {
          expect(places.knob(i)[1] - 8).toBeGreaterThan(room.view.top);
          expect(places.wheel(i)[1] + 7.8).toBeLessThanOrEqual(room.view.top + room.view.height);
        }
      }
    }
  });
});
