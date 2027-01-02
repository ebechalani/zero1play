import { describe, expect, it } from 'vitest';
import { ANSWER_TIME, showPace } from '@zero1/engine-sdk';
import { createRng } from '@zero1/core';
import { advise, put, turn, wayTo } from './bench.ts';
import { TASK_IDS } from './names.ts';
import { at, isAlike, isInsulator, isWire, type Kind, type Placed, type Side } from './parts.ts';
import { simulate } from './solver.ts';
import { buildTask, isSolved, type Task } from './tasks.ts';

const p = (id: string, kind: Kind, x: number, y: number, rot: Side = 0): Placed => ({ id, kind, x, y, rot });
/** A frame of wires, three studs wide. The middle of the upper and lower side and more can be filled. */
const frame = (...parts: Placed[]) => [p('tl', 'corner', 0, 0, 0), p('tr', 'corner', 2, 0, 1), p('br', 'corner', 2, 2, 2), p('bl', 'corner', 0, 2, 3), p('l', 'wire', 0, 1, 1), p('r', 'wire', 2, 1, 1), ...parts].filter((part, i, all) => !all.slice(i + 1).some((later) => later.x === part.x && later.y === part.y));
const battery = p('b', 'battery', 1, 2);
const lamp = p('a', 'lamp', 1, 0);
const power = (parts: Placed[], id: string, closed: string[] = []) => simulate(parts, { closed }).readings.get(id)!.power;

describe('the current', () => {
  it('lets one lamp shine at one battery, and knows its strength', () => {
    const { readings, shorted } = simulate(frame(battery, lamp));
    expect(readings.get('a')!.power).toBeCloseTo(1, 2);
    // 3 volts through 10 ohms and the inner 0.5 of the battery.
    expect(Math.abs(readings.get('l')!.flows[0])).toBeCloseTo(3 / 10.5, 3);
    expect(shorted).toEqual([]);
  });
  it('flows from plus to minus, and nothing gets lost', () => {
    const { readings } = simulate(frame(battery, lamp));
    // Out of the plus on the right, up, through the lamp from right to left.
    expect(readings.get('a')!.flows[1]).toBeGreaterThan(0.2);
    for (const { flows } of readings.values()) expect(flows.reduce((sum, flow) => sum + flow, 0)).toBeCloseTo(0, 6);
  });
  it('needs a closed loop, and stops at wood', () => {
    expect(power(frame(battery, lamp).filter(({ id }) => id !== 'l'), 'a')).toBe(0);
    expect(power(frame(battery, lamp, p('s', 'stick', 0, 1, 1)), 'a')).toBe(0);
    expect(power(frame(battery, lamp, p('s', 'spoon', 0, 1, 1)), 'a')).toBeCloseTo(1, 2);
  });
  it('makes two lamps in a row dim: a quarter of the power', () => {
    const parts = frame(battery, lamp, p('c', 'lamp', 0, 1, 1));
    expect(power(parts, 'a')).toBeCloseTo((3 / 20.5) ** 2 / (3 / 10.5) ** 2, 2);
    expect(power(parts, 'a')).toBeCloseTo(power(parts, 'c'), 6);
  });
  it('keeps two lamps side by side bright', () => {
    const parts = frame(battery, lamp, p('l', 'tee', 0, 1, 3), p('r', 'tee', 2, 1, 1), p('c', 'lamp', 1, 1));
    expect(power(parts, 'a')).toBeGreaterThan(0.9);
    expect(power(parts, 'a')).toBeCloseTo(power(parts, 'c'), 2);
  });
  it('opens the fuse when nothing slows it down, and burns nothing', () => {
    const { readings, shorted, hot } = simulate(frame(battery, p('w', 'wire', 1, 0)));
    expect(shorted).toEqual(['b']);
    expect(hot).toContain('w');
    for (const { flows } of readings.values()) expect(Math.max(...flows.map(Math.abs))).toBe(0);
    // A wire beside the lamp takes everything.
    const beside = frame(battery, lamp, p('l', 'tee', 0, 1, 3), p('r', 'tee', 2, 1, 1), p('w', 'wire', 1, 1));
    expect(simulate(beside).shorted).toEqual(['b']);
    expect(power(beside, 'a')).toBe(0);
  });
  it('adds two batteries, or cancels them', () => {
    expect(power(frame(battery, lamp, p('c', 'battery', 0, 1, 1)), 'a')).toBeCloseTo((6 / 11) ** 2 / (3 / 10.5) ** 2, 1);
    expect(power(frame(battery, lamp, p('c', 'battery', 0, 1, 3)), 'a')).toBe(0);
  });
  it('goes through a coloured light in one direction only, and turns a motor both ways', () => {
    expect(power(frame(battery, p('d', 'led', 1, 0, 2)), 'd')).toBeGreaterThan(0.5);
    expect(power(frame(battery, p('d', 'led', 1, 0, 0)), 'd')).toBe(0);
    const spin = (rot: Side) => simulate(frame({ ...battery, rot }, p('m', 'motor', 1, 0))).readings.get('m')!.flows[0];
    expect(spin(0)).toBeCloseTo(-spin(2), 6);
  });
  it('obeys a switch, and a resistor makes a lamp weaker', () => {
    const parts = frame(battery, lamp, p('s', 'switch', 0, 1, 1));
    expect([power(parts, 'a'), power(parts, 'a', ['s'])]).toEqual([0, expect.closeTo(1, 2)]);
    const weak = power(frame(battery, lamp, p('r', 'resistor', 0, 1, 1)), 'a');
    expect(weak).toBeGreaterThan(0.1);
    expect(weak).toBeLessThan(0.6);
  });
});

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7919 + 1);
const each = (check: (task: Task) => void) => {
  for (const id of TASK_IDS) for (const seed of SEEDS) check(buildTask(id, seed));
};
const about = (task: Task) => `${task.id} ${JSON.stringify(task.solution)}`;

describe('the tasks', () => {
  it('can all be solved, and the solution that is shown is one', () => each((task) => expect(isSolved(task.solution, task.cases), about(task)).toBe(true)));
  it('are not solved from the beginning', () => each((task) => expect(isSolved(task.fixed, task.cases), about(task)).toBe(false)));
  it('have everything on the shelf that the solution needs, and no stud that is used twice', () =>
    each((task) => {
      for (const part of task.solution) expect([...task.fixed, ...task.loose].some(({ id }) => id === part.id)).toBe(true);
      for (const part of task.solution) expect(at(task.solution, part)).toBe(part);
      expect(new Set([...task.fixed, ...task.loose].map(({ id }) => id)).size).toBe(task.fixed.length + task.loose.length);
      expect(task.loose.length).toBeLessThanOrEqual(7);
      expect(task.solution.every(({ x, y }) => x >= 0 && y >= 0 && x < task.cols && y < task.rows)).toBe(true);
      expect(Math.max(task.cols, task.rows)).toBeLessThanOrEqual(5);
    }));
  it('need every loose part of the solution', () =>
    each((task) => {
      for (const { id } of task.loose) if (task.solution.some((part) => part.id === id)) expect(isSolved(task.solution.filter((part) => part.id !== id), task.cases), `${id} in ${about(task)}`).toBe(false);
    }));
  it('on the first level only one thing helps', () => {
    for (const id of ['gap', 'thing', 'corner', 'source'] as const) {
      for (const seed of SEEDS) {
        const task = buildTask(id, seed);
        const [place] = task.places!;
        const good = task.loose.filter((part) => isSolved(put(task.fixed, part, place, task), task.cases));
        expect(good.map(({ id }) => id), about(task)).toEqual([task.solution.find(({ x, y }) => x === place.x && y === place.y)!.id]);
        expect(task.loose.filter(({ kind }) => isInsulator(kind)).length).toBeGreaterThan(0);
      }
    }
  });
  it('can be solved by following the hints, from the shelf and from a mess', () =>
    each((task) => {
      const starts = [task.fixed, task.loose.reduce((parts, part, i) => (task.places?.[i] ? put(parts, part, task.places[i], task) : parts), task.fixed)];
      for (let parts of starts) {
        for (let steps = 0; steps < 40 && !isSolved(parts, task.cases); steps++) {
          const advice = advise(task, parts, task.loose);
          if (advice.kind === 'none') break;
          parts = advice.kind === 'turn' ? turn(parts, advice.piece) : put(parts, task.loose.find(({ id }) => id === advice.piece)!, { x: advice.cell.x, y: advice.cell.y }, task);
        }
        expect(isSolved(parts, task.cases), about(task)).toBe(true);
      }
    }));
});

describe('the shown solution', () => {
  /** What a child may have done before: some things lie anywhere, turned anyhow. */
  const mess = (task: Task, seed: number) => {
    const rng = createRng(seed);
    const cells = task.places ?? Array.from({ length: task.cols * task.rows }, (_, i) => ({ x: i % task.cols, y: Math.floor(i / task.cols) })).filter((cell) => !at(task.fixed, cell));
    return rng.sample(task.loose, rng.int(0, Math.min(cells.length, task.loose.length))).reduce((parts, part) => turn(put(parts, part, rng.pick(cells), task), part.id, rng.int(0, 3)), task.fixed);
  };
  it('goes on from what the child has built, one part at a time, and ends with a circuit that works', () =>
    each((task) => {
      for (const seed of [1, 2, 3]) {
        const start = mess(task, seed);
        const way = wayTo(task, start, task.loose);
        expect(isSolved(way.at(-1) ?? start, task.cases), about(task)).toBe(true);
        for (const [i, parts] of way.entries()) {
          const before = way[i - 1] ?? start;
          const isLast = i === way.length - 1;
          const fresh = parts.filter((part) => !before.includes(part));
          expect(fresh.length, about(task)).toBeLessThanOrEqual(1);
          if (!isLast) expect(fresh).toHaveLength(1);
        }
        // Everything that is right stays where it is.
        const isRight = (part: Placed) => task.solution.some((wanted) => wanted.x === part.x && wanted.y === part.y && wanted.mark === part.mark && isAlike(wanted, part));
        for (const part of start.filter(isRight)) expect(way.at(-1) ?? start, about(task)).toContain(part);
      }
    }));
  it('is slow enough to follow and over before the player goes on', () =>
    each((task) => {
      const steps = wayTo(task, task.fixed, task.loose).length + 2 * task.cases.length;
      expect(showPace(steps, 1400), about(task)).toBeGreaterThan(400);
      expect(steps * showPace(steps, 1400)).toBeLessThan(ANSWER_TIME - 1000);
    }));
  it('and every hint has something to show as long as something is wrong', () =>
    each((task) => {
      for (const seed of [4, 5, 6]) {
        const parts = mess(task, seed);
        if (!isSolved(parts, task.cases)) expect(advise(task, parts, task.loose).kind, about(task)).not.toBe('none');
      }
    }));
});

describe('putting parts down', () => {
  const board = { cols: 3, rows: 3 };
  it('turns them so that they meet their neighbours', () => {
    const parts = frame(battery, lamp).filter(({ id }) => id !== 'tr' && id !== 'l');
    const done = put(put(parts, { id: 'n', kind: 'corner', rot: 0 }, { x: 2, y: 0 }, board), { id: 'm', kind: 'wire', rot: 0 }, { x: 0, y: 1 }, board);
    expect(power(done, 'a')).toBeCloseTo(1, 2);
  });
  it('exchanges two parts, or sends the old one back to the shelf', () => {
    const two = [p('a', 'lamp', 0, 0), p('s', 'switch', 1, 0)];
    expect(put(two, two[0], { x: 1, y: 0 }, board).map(({ id, x }) => `${id}${x}`).sort()).toEqual(['a1', 's0']);
    expect(put(two, { id: 'w', kind: 'wire', rot: 0 }, { x: 1, y: 0 }, board).map(({ id }) => id).sort()).toEqual(['a', 'w']);
    expect(isWire('wire')).toBe(true);
  });
});
