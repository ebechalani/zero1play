import { describe, expect, it } from 'vitest';
import { planStage } from '@zero1/engine-sdk';
import { bestPlan, LIP, type Question, type Setting } from './shapes.ts';

/** What the player leaves for a stage: phones upright and lying, tablets, laptops, whiteboards. */
const ROOMS = [[344, 359], [374, 576], [634, 314], [771, 492], [1028, 664], [1548, 971]] as const;
/** Places, pictures that fit nowhere, and the wish for bigger things. */
const GAMES = [[2, 0, 1], [3, 0, 1.6], [5, 1, 1], [8, 3, 1.6]] as const;

/** Words of so many letters, on one line and on two. */
const wordsOf = (longest: number, shortest: number): Setting[] => [1, 2].map((lines) => ({ width: (longest * 0.56) / lines, least: (shortest * 0.56) / lines, height: lines * 1.2 }));
const SHORT = wordsOf(7, 3);
const LONG = wordsOf(20, 7);

const questions = (some: Partial<Question>): Question[] =>
  ROOMS.flatMap(([width, height]) => GAMES.map(([places, strangers, scale]) => ({ mode: 'shadow', named: false, settings: SHORT, ...some, room: { width, height }, scale, places, pieces: places + strangers })));

/** What `StageLayout` makes of a plan. */
function drawn(question: Question) {
  const plan = bestPlan(question);
  const [width, height] = [question.room.width - 24, question.room.height - 24];
  const gap = Math.round(Math.min(28, Math.max(10, Math.min(width, height) * 0.028)));
  const half = ({ max, ...rest }: (typeof plan)['places'], count: number) => ({ ...rest, count, max: max * question.scale });
  const { question: grid, tray } = planStage({ width, height, gap, padding: gap }, half(plan.places, question.places), half(plan.pieces, question.pieces), plan.direction);
  return { plan, grid, tray, inside: plan.inside(grid) };
}

describe('drag-drop: how big everything is', () => {
  it.each([
    ['shadow', false, 45], ['shadow', true, 26], ['pairs', false, 40], ['pairs', true, 20], ['words', false, 34],
  ] as const)('%s, with names: %s, has room for everything in every window', (mode, named, least) => {
    for (const settings of [SHORT, LONG]) for (const question of questions({ mode, named, settings })) {
      const { plan, grid, tray, inside: { tile, rim, text, tag } } = drawn(question);
      // The layout may not decide otherwise, or everything inside would have other proportions.
      expect([grid.cols, tray.cols]).toEqual([plan.places.cols, plan.pieces.cols]);
      const lip = rim * LIP;
      if (mode === 'shadow') {
        expect(grid.cols * tile.width + (grid.cols + 1) * rim).toBeLessThanOrEqual(grid.cols * (grid.width + grid.gap) + 0.5);
        expect(grid.rows * tile.height + (grid.rows + 1) * rim + lip).toBeLessThanOrEqual(grid.rows * (grid.height + grid.gap) + 0.5);
      } else if (mode === 'pairs') {
        const [across, along] = plan.lying ? [2, 1] : [1, 2];
        expect(across * tile.width + (across + 1) * rim).toBeLessThanOrEqual(grid.width + 0.5);
        expect(along * tile.height + (along + 1) * rim + lip).toBeLessThanOrEqual(grid.height + 0.5);
      } else {
        const frame = tile.width + 2 * rim;
        const [across, along] = plan.lying ? [frame + tag!.width, Math.max(frame + lip, tag!.height)] : [Math.max(frame, tag!.width), frame + lip + tag!.height];
        expect(across).toBeLessThanOrEqual(grid.width + 0.5);
        expect(along).toBeLessThanOrEqual(grid.height + 0.5);
        expect(text!.width).toBeLessThanOrEqual(tag!.width);
        expect(text!.height).toBeLessThanOrEqual(tag!.height);
      }
      expect(Math.min(tile.width, tile.height, tray.width, tray.height)).toBeGreaterThanOrEqual(least);
    }
  });

  it('gives a piece about the size of its hollow', () => {
    for (const mode of ['shadow', 'pairs', 'words'] as const) for (const question of questions({ mode })) {
      const { tray, inside } = drawn(question);
      expect(Math.max(tray.width / inside.tile.width, inside.tile.width / tray.width)).toBeLessThan(1.8);
    }
  });

  it('has readable words on its tags', () => {
    // Eight words and eleven pictures are too much for the smallest phone.
    for (const question of questions({ mode: 'words' })) expect(drawn(question).inside.text!.letters).toBeGreaterThanOrEqual(question.places === 8 && question.room.width < 350 ? 16 : 18);
  });

  it('writes names below pictures, but not where nobody could read them', () => {
    const [big, small] = [{ width: 1028, height: 664 }, { width: 344, height: 359 }];
    const names = { mode: 'pairs', named: true, scale: 1 } as const;
    expect(bestPlan({ ...names, room: big, places: 3, pieces: 3, settings: SHORT }).text!.letters).toBeGreaterThan(24);
    expect(bestPlan({ ...names, room: small, places: 3, pieces: 3, settings: SHORT }).text!.letters).toBeGreaterThanOrEqual(18);
    expect(bestPlan({ ...names, room: small, places: 8, pieces: 11, settings: LONG }).text).toBeUndefined();
  });
});
