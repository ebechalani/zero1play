import { createRng, type Rng } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { advise, type Advice } from './advise.ts';
import type { RobotRound } from './logic.ts';
import { count, edit, find, fromBlocks, isRing, newRing, TIMES, toBlocks, type Bead } from './program.ts';
import { ARROW_COMMANDS, breakProgram, countBlocks, inventMap, runProgram, solve, solveWithRepeats, TURN_COMMANDS, type Block, type Control } from './world.ts';

type Round = Pick<RobotRound, 'map' | 'control' | 'commands' | 'repeat' | 'maxBlocks' | 'solution'>;

function invent(rng: Rng): Round {
  const [control, repeat] = [rng.pick<Control>(['arrows', 'turns']), rng.next() < 0.6];
  const map = inventMap(rng, { cols: rng.int(3, 8), rows: rng.int(2, 6), walls: rng.int(0, 12), items: rng.int(0, 3), control, repeating: repeat && rng.next() < 0.6 });
  const solution = repeat ? solveWithRepeats(map, control)! : solve(map, control)!.map((type): Block => ({ type }));
  // Sometimes there is just enough room for the shortest program.
  const maxBlocks = countBlocks(solution) + (rng.next() < 0.3 ? 0 : 4);
  return { map, control, repeat, solution, commands: [...(control === 'arrows' ? ARROW_COMMANDS : TURN_COMMANDS)], maxBlocks };
}

/** Anything a child could leave on the string. */
function scribble(rng: Rng, { commands, repeat, maxBlocks }: Round, newId: () => string): Bead[] {
  const program: Bead[] = [];
  for (let room = rng.int(0, maxBlocks); room > 0; ) {
    if (!repeat || rng.next() < 0.75) {
      program.push({ id: newId(), type: rng.pick(commands) });
      room -= 1;
      continue;
    }
    const body = Array.from({ length: Math.min(room - 1, rng.int(0, 4)) }, () => ({ id: newId(), type: rng.pick(commands) }));
    program.push({ ...newRing(newId()), times: rng.int(TIMES.min, TIMES.max), body });
    room -= body.length + 1;
  }
  return program;
}

/** What the stage does when a child follows the second hint. */
function obey(program: readonly Bead[], advice: Advice, room: number, id: string): readonly Bead[] {
  const work = { program, into: null, past: [] };
  switch (advice.kind) {
    case 'play':
      return program;
    case 'bead':
      return edit(work, advice.instead ? { type: 'replace', id: advice.id, bead: { id, type: advice.instead } } : { type: 'remove', id: advice.id }, room).program;
    case 'times': {
      const ring = find(program, advice.id);
      const times = isRing(ring) && ring.times < TIMES.max ? ring.times + 1 : TIMES.min;
      return edit(work, { type: 'times', id: advice.id, times }, room).program;
    }
    case 'next':
      return edit(work, { type: 'add', bead: advice.command === 'repeat' ? newRing(id) : { id, type: advice.command }, place: advice.place }, room).program;
  }
}

describe('hints for the robot', () => {
  it('lead from any program to the goal', () => {
    const rng = createRng(7);
    let ids = 0;
    const newId = () => `bead-${(ids += 1)}`;
    for (let i = 0; i < 160; i++) {
      const round = invent(rng);
      let program: readonly Bead[] = i % 5 === 0 ? [] : scribble(rng, round, newId);
      const start = JSON.stringify(toBlocks(program));
      let touches = 0;
      for (let advice = advise(round, program); advice.kind !== 'play'; advice = advise(round, program)) {
        const next = obey(program, advice, round.maxBlocks, newId());
        expect(next, `nothing happens after ${JSON.stringify(advice)}`).not.toBe(program);
        expect(count(next)).toBeLessThanOrEqual(round.maxBlocks);
        program = next;
        touches += 1;
        expect(touches, `goes round in circles from ${start}`).toBeLessThan(120);
      }
      expect(runProgram(round.map, toBlocks(program)).success).toBe(true);
    }
  });

  it('find the mistake in a program to repair', () => {
    const rng = createRng(11);
    for (let i = 0; i < 120; i++) {
      const round = invent(rng);
      let ids = 0;
      const program = fromBlocks(breakProgram(rng, round.map, round.solution), () => `bead-${(ids += 1)}`);
      const advice = advise(round, program);
      // A number may need more than one touch.
      if (advice.kind === 'times') continue;
      expect(runProgram(round.map, toBlocks(obey(program, advice, round.maxBlocks, 'new'))).success).toBe(true);
    }
  });
});
