import { describe, expect, it } from 'vitest';
import { fitString, planStage } from './layout.ts';
import { count, newRing, type Bead } from './program.ts';

/** The stages of a big screen, a laptop, two tablets, and phones held both ways. */
const STAGES = [[1500, 960], [1030, 640], [760, 640], [740, 760], [370, 620], [640, 330], [340, 380]] as const;

describe.each([1, 1.4])('the string of a level with rings, with pieces of size %f', (scale) => {
  it.each(STAGES)('does not cut a ring with two commands on a stage of %i x %i', (width, height) => {
    for (const maxBlocks of [3, 5, 8, 10]) {
      const plan = planStage({ width, height, scale, cols: 6, rows: 5, beads: maxBlocks, commands: 5, rings: true, words: false });
      const ring: Bead = { ...newRing('ring'), body: [{ id: 'a', type: 'go-up' }, { id: 'b', type: 'go-right' }] };
      const { rings } = fitString(plan, [ring], maxBlocks - count([ring]));
      expect(rings, `${maxBlocks} places, ${plan.perRow} in a row`).toHaveLength(1);
    }
  });
});
