import { LANGS } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { askOf, wordsOf } from './ask.ts';
import { gapOf, linesIn, planQuestion, planSentence, planWindows, rowsOf, type Box } from './room.ts';
import { SENTENCES } from './sentences.ts';
import { WORLD } from './world/index.ts';

/** These tests play whole games or compare everything with everything. A busy computer may need long for that. */
const LONG = { timeout: 90_000 };

const LEVELS = [1, 2, 3] as const;
/** About as wide as our letters. Marks of Arabic have no width. */
const measure = (text: string) => text.replace(/[\u064B-\u0652\u0670]/g, '').length * 0.56;
const STAGES: Box[] = [{ width: 340, height: 380 }, { width: 560, height: 250 }, { width: 520, height: 500 }, { width: 800, height: 600 }, { width: 1500, height: 900 }];
const lineOf = (lang: string) => (lang === 'ar' ? 1.6 : 1.22);
const all = (count: number) => Array.from({ length: count }, (_, i) => i);

describe('the room', () => {
  it('counts lines', () => {
    expect(linesIn('one two three', 100, measure)).toBe(1);
    expect(linesIn('one two three', 5, measure)).toBe(2);
    expect(linesIn('extraordinary', 5, measure)).toBe(Infinity);
  });
  it('breaks a sentence into rows of about the same width', () => {
    expect(rowsOf([100, 100, 100, 100], 10, 340)).toEqual([[0, 1], [2, 3]]);
    expect(rowsOf([100, 100, 100], 10, 340)).toEqual([[0, 1, 2]]);
    expect(rowsOf([400, 100], 10, 340)).toBeNull();
  });
  it('is enough for every question on every stage', () => {
    for (const { width, height } of STAGES) {
      const between = gapOf({ width, height });
      for (const lang of LANGS) {
        for (const level of LEVELS) {
          all(WORLD[level].length).forEach((index) => {
            const { question, answers, picture } = askOf({ mode: 'world', level, index, order: [0, 1, 2, 3] }, lang);
            const plan = planQuestion({ width, height, question, answers: answers.map(({ text }) => text), hasPicture: !!picture, arePictures: answers.every((one) => one.picture), line: lineOf(lang), scale: 1, measure });
            const name = `${width}x${height} ${question}`;
            const rows = Math.ceil(answers.length / plan.cols);
            const [wide, high] = [plan.cols * plan.card.width + (plan.cols - 1) * plan.gap, rows * plan.card.height + (rows - 1) * plan.gap];
            expect(plan.isBeside ? plan.board.width + between + wide : Math.max(wide, plan.board.width), name).toBeLessThanOrEqual(width + 1);
            expect(plan.isBeside ? Math.max(high, plan.board.height) : plan.board.height + between + high, name).toBeLessThanOrEqual(height + 1);
            // Letters that children can read, and cards that fingers can hit.
            expect(plan.font, name).toBeGreaterThanOrEqual(15);
            expect(plan.answerFont, name).toBeGreaterThanOrEqual(12);
            expect(plan.card.height, name).toBeGreaterThanOrEqual(48);
          });
        }
      }
    }
  });
  it('is enough for every sentence on every stage', LONG, () => {
    for (const { width, height } of STAGES) {
      const between = gapOf({ width, height });
      for (const lang of LANGS) {
        for (const level of LEVELS) {
          all(SENTENCES[lang][level].length).forEach((index) => {
            const words = wordsOf({ lang, level, index }).map(({ text, after }) => text + after);
            const plan = planSentence({ width, height, sayings: ['Touch all the adjectives.'], words, line: lineOf(lang), scale: 1, measure });
            const name = `${width}x${height} ${words.join(' ')}`;
            expect(plan.rows.flat(), name).toEqual(all(words.length));
            const high = plan.rows.length * plan.cardHeight + (plan.rows.length - 1) * plan.gap;
            const wide = Math.max(...plan.rows.map((row) => row.reduce((sum, i) => sum + plan.widths[i] + plan.gap, -plan.gap)));
            expect(plan.isBeside ? plan.board.width + between + wide : Math.max(wide, plan.board.width), name).toBeLessThanOrEqual(width + 1);
            expect(plan.isBeside ? Math.max(high, plan.board.height) : plan.board.height + between + high, name).toBeLessThanOrEqual(height + 1);
            expect(plan.wordFont, name).toBeGreaterThanOrEqual(18);
          });
        }
      }
    }
  });
  it('is never too small to be drawn', () => {
    for (const { width, height } of [{ width: 300, height: 220 }, { width: 200, height: 90 }, { width: 40, height: 700 }, { width: 1, height: 1 }]) {
      const words = wordsOf({ lang: 'en', level: 3, index: 7 }).map(({ text }) => text);
      expect(planSentence({ width, height, sayings: ['Touch all the adjectives.'], words, line: 1.22, scale: 1.4, measure }).rows.flat()).toHaveLength(words.length);
      const answers = ['one', 'two', 'three', 'four', 'five', 'six'];
      expect(planQuestion({ width, height, question: 'A very long question about counting?', answers, hasPicture: true, arePictures: false, line: 1.6, scale: 1.4, measure }).cols).toBeGreaterThan(0);
      expect(planWindows({ width, height, words: answers, direction: 'line', line: 1.6, scale: 1, measure }).cols).toBeGreaterThan(0);
    }
  });
  it('is enough for the longest list of words', () => {
    const words = ['elephant', 'strawberry', 'pineapple', 'helicopter', 'cow', 'fox', 'sun', 'moon', 'star', 'tree', 'book', 'ball'];
    for (const { width, height } of STAGES) {
      for (const direction of ['line', 'column'] as const) {
        const plan = planWindows({ width, height, words, direction, line: 1.22, scale: 1, measure });
        const rows = Math.ceil(words.length / plan.cols);
        expect(plan.cols * plan.window.width + (plan.cols - 1) * plan.gap).toBeLessThanOrEqual(plan.board.width);
        expect(rows * plan.window.height + (rows - 1) * plan.gap).toBeLessThanOrEqual(plan.board.height);
        expect(plan.font, `${width}x${height}`).toBeGreaterThanOrEqual(12);
      }
    }
  });
});
