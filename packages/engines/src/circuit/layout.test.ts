import { createRng, zRules, type Difficulty } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import type { Box } from './boxes.ts';
import { boardFor, starter } from './free.ts';
import { thingsOf } from './GoalCard.tsx';
import { planBench } from './layout.ts';
import { circuit, type CircuitRound, type GatesRound } from './logic.ts';
import { planGates, planMachine } from './machine.ts';
import { ways } from './gates.ts';
import { TASK_IDS } from './names.ts';
import { isSolved, buildTask } from './tasks.ts';
import { put } from './bench.ts';

/** From the smallest phone to a big screen: what is left for the stage. */
const STAGES = [[340, 380], [330, 440], [366, 560], [560, 250], [700, 300], [740, 600], [960, 620], [1500, 900]] as const;

const isInside = (box: Box, width: number, height: number) => box.x >= -1 && box.y >= -1 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1;
const overlap = (a: Box, b: Box) => a.x + a.width > b.x + 1 && b.x + b.width > a.x + 1 && a.y + a.height > b.y + 1 && b.y + b.height > a.y + 1;
function expectTidy(boxes: Box[], width: number, height: number) {
  boxes.forEach((box, i) => {
    expect(isInside(box, width, height), `box ${i} of ${JSON.stringify(boxes)}`).toBe(true);
    boxes.slice(i + 1).forEach((other) => expect(overlap(box, other), JSON.stringify([box, other])).toBe(false));
  });
}

describe.each(STAGES)('a stage of %d by %d', (width, height) => {
  it.each(TASK_IDS)('has room for the task %s', (id) => {
    for (const seed of [1, 2, 3, 4]) {
      const task = buildTask(id, seed);
      const { switches, results } = thingsOf(task);
      const isSimple = task.places?.length === 1;
      const plan = planBench({ width, height, cols: task.cols, rows: task.rows, parts: task.loose.length, cases: isSimple ? 0 : task.cases.length, switches: switches.length, results: results.length, tools: task.places ? 0 : 2 });
      expectTidy([plan.board, plan.goal, task.loose.length > 0 ? plan.shelf : null, plan.tools].filter((box) => box !== null), width, height);
      expect(plan.cell).toBeGreaterThanOrEqual(36);
    }
  });

  it('has room for a workshop', () => {
    const board = boardFor({ width, height }, 13, 4, 1);
    const plan = planBench({ width, height, ...board, parts: 13, cases: 0, switches: 0, results: 0, tools: 4 });
    expectTidy([plan.board, plan.shelf, plan.tools!], width, height);
    expect(plan.cell).toBeGreaterThanOrEqual(36);
  });

  it('has room for all machines with doors', () => {
    for (const level of [1, 2, 3] as Difficulty[]) {
      const config = circuit.schema.parse({ mode: 'gates' });
      const rounds = circuit.plan(config, { difficulty: level, rng: createRng(level), rules: zRules.parse({ rounds: 10 }) } as never) as CircuitRound[];
      for (const { nodes, switches, choices, ask } of rounds as GatesRound[]) {
        const plan = planGates({ width, height, zoom: 1, machine: planMachine(nodes, switches), rows: ask === 'door' ? 2 ** switches : ways(nodes, switches).length, switches, choices: choices.length });
        expectTidy([plan.machine, plan.table, plan.tray].filter((box) => box !== null), width, height);
      }
    }
  });
});

describe('the workshop', () => {
  it('begins with a circuit that one straight wire closes', () => {
    for (const board of [{ cols: 4, rows: 3 }, { cols: 5, rows: 4 }, { cols: 6, rows: 4 }]) {
      const parts = starter(1, board);
      const battery = parts.find(({ kind }) => kind === 'battery')!;
      const lamp = parts.find(({ kind }) => kind === 'lamp')!;
      const goal = [{ closed: [], out: [], wants: { [lamp.id]: 'on' as const } }];
      expect(isSolved(parts, goal)).toBe(false);
      expect(isSolved(put(parts, { id: 'new', kind: 'wire', rot: 0 }, { x: battery.x + 1, y: battery.y }, board), goal)).toBe(true);
    }
  });
});
