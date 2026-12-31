import { describe, expect, it } from 'vitest';
import type { LightRound } from './logic.ts';
import { TASK_IDS } from './names.ts';
import { gapExercise, shineExercise } from './paper.ts';
import { isSolved } from './tasks.ts';

const rounds = TASK_IDS.flatMap((task) => [1, 2, 3, 4, 5].map((seed): LightRound => ({ mode: 'light', task, seed })));

describe('circuits on paper', () => {
  it('has a lamp that shines when nothing is wrong, and fewer when something is', () => {
    for (const round of rounds) {
      const [right, wrong] = [shineExercise(round, false), shineExercise(round, true)];
      expect(right.lit.length, round.task).toBeGreaterThan(0);
      expect(wrong.lit.length, round.task).toBeLessThan(right.lit.length);
    }
  });

  it('shows everything that has to be drawn, and nothing where there is nothing to draw', () => {
    for (const round of rounds) {
      const exercise = gapExercise(round);
      if (round.task === 'flip' || round.task === 'arrow') expect(exercise).toBeNull();
      else {
        const { task, drawn, parts } = exercise!;
        expect(isSolved([...task.fixed, ...drawn], task.cases)).toBe(true);
        for (const { id } of drawn) expect(parts.map((part) => part.id)).toContain(id);
      }
    }
  });
});
