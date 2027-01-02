import { createRng, type Difficulty, type Lang, type PlanContext } from '@zero1/core';
import { phraseProblems } from '@zero1/i18n';
import { describe, expect, it } from 'vitest';
import { dotAt, lettersOn, neighbour, noteOf, passes, planBoard, questionOf } from './layout.ts';
import { LIST, PICTURE_IDS } from './list.ts';
import { ALPHABETS, dots, type DotsRound } from './logic.ts';
import { readDots } from './outline.ts';
import { placeLabels } from './paper.ts';
import { PICTURES } from './pictures/index.ts';
import { letterName, S } from './strings.ts';
import { readKey } from './useKeys.ts';

const context = (seed: number, difficulty: Difficulty, lang: Lang = 'en', rules: Partial<PlanContext['rules']> = {}) =>
  ({ rng: createRng(seed), difficulty, lang, numerals: 'latin', rules: { shuffle: true, ...rules }, catalog: [], resource: () => undefined }) as unknown as PlanContext;
const plan = (config: object, seed = 1, difficulty: Difficulty = 1, lang: Lang = 'en', rules: Partial<PlanContext['rules']> = {}) => dots.plan(dots.schema.parse(config), context(seed, difficulty, lang, rules));
const LEVELS = [1, 2, 3] as const;
const eachGame = (config: object, check: (rounds: DotsRound[], level: Difficulty, seed: number) => void, lang: Lang = 'en') => {
  for (const level of LEVELS) for (let seed = 1; seed <= 40; seed++) check(plan(config, seed, level, lang), level, seed);
};

describe('the pictures', () => {
  it.each(PICTURE_IDS)('%s has the dots that the list promises, all of them on its sheet', (id) => {
    const { width, height, dots: line } = PICTURES[id];
    const points = readDots(line);
    expect(points).toHaveLength(LIST[id].dots);
    expect(points.length).toBeGreaterThanOrEqual(5);
    expect(points.length).toBeLessThanOrEqual(30);
    expect(new Set(points.map(({ x, y }) => `${x},${y}`)).size).toBe(points.length);
    for (const { x, y } of points) expect(x > 0 && y > 0 && x < width && y < height).toBe(true);
  });
  it('there are enough for every level', () => {
    const between = (min: number, max: number) => PICTURE_IDS.filter((id) => LIST[id].dots >= min && LIST[id].dots <= max).length;
    expect([between(5, 9), between(10, 18), between(18, 30)].every((count) => count >= 10)).toBe(true);
  });
});

describe('the board', () => {
  // The smallest stage, a phone that lies on its side, and bigger ones.
  const SIZES = [[340, 380, 1, 26], [560, 250, 1, 18], [700, 560, 1.2, 40], [1400, 800, 1.6, 60]] as const;
  it.each(SIZES)('dots never touch each other nor the edge on %d x %d', (width, height, scale, least) => {
    for (const id of PICTURE_IDS) {
      for (const hasSign of [false, true]) {
        const { dots: points, size, sign } = planBoard({ width, height, scale }, PICTURES[id], hasSign);
        expect(size, id).toBeGreaterThanOrEqual(least);
        points.forEach((a, i) => {
          expect(a.x - size / 2 >= 0 && a.y - size / 2 >= 0 && a.x + size / 2 <= width && a.y + size / 2 <= height, `${id} ${i}`).toBe(true);
          for (const b of points.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y), id).toBeGreaterThan(size);
          if (hasSign) expect(Math.abs(a.x - sign.x) > 38 * sign.grow || Math.abs(a.y - sign.y) > 24 * sign.grow, id).toBe(true);
        });
      }
    }
  });
  it('writes small enough for long numbers', () => {
    expect(lettersOn(30, ['1', '9'])).toBeGreaterThan(lettersOn(30, ['1', '10']));
    expect(lettersOn(30, ['5', '100'])).toBeLessThan(15);
  });
  it('the melody rises and ends on its home note', () => {
    for (const count of [5, 9, 14, 26, 30]) {
      const notes = Array.from({ length: count }, (_, i) => noteOf(i, count));
      expect(notes.every((note, i) => i === 0 || note > notes[i - 1])).toBe(true);
      expect(notes.at(-1)! % 12).toBe(0);
      expect(notes[0]).toBeGreaterThanOrEqual(43);
    }
  });
  it('asks a question for every five dots or so', () => {
    expect(new Set(Array.from({ length: 5 }, (_, i) => questionOf(i, 5))).size).toBe(1);
    expect(new Set(Array.from({ length: 26 }, (_, i) => questionOf(i, 26))).size).toBe(5);
  });
  it('arrows find the nearest free dot in their direction', () => {
    const points = readDots('0,0 100,0 200,0 100,90');
    expect(neighbour(points, 0, [1, 0], () => true)).toBe(1);
    expect(neighbour(points, 0, [1, 0], (dot) => dot !== 1)).toBe(2);
    expect(neighbour(points, 0, [-1, 0], () => true)).toBe(0);
    expect(neighbour(points, 1, [0, 1], () => true)).toBe(3);
  });
  it('a fast stroke misses no dot on its way', () => {
    expect(passes({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 6, corner: false })).toBe(6);
    expect(passes({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 3, y: 4, corner: false })).toBe(5);
  });
});

describe('the rounds', () => {
  it('have the right number of dots, are all different and get longer', () => {
    const ranges = { 1: [5, 9], 2: [10, 18], 3: [18, 30] };
    for (const mode of ['next', 'numbers', 'letters', 'steps']) {
      eachGame({ mode }, (rounds, level) => {
        const counts = rounds.map(({ picture }) => LIST[picture].dots);
        expect(counts.every((count) => count >= ranges[level][0] && count <= ranges[level][1])).toBe(true);
        expect(counts).toEqual(counts.toSorted((a, b) => a - b));
        expect(new Set(rounds.map(({ picture }) => picture)).size).toBe(rounds.length);
      });
    }
  });
  it('count by one, beginning at one', () => {
    eachGame({ mode: 'numbers' }, (rounds, level) => {
      rounds.forEach(({ labels, picture, step }, round) => {
        expect(labels).toEqual(Array.from({ length: LIST[picture].dots }, (_, i) => Number(labels[0]) + i));
        expect(step).toBeNull();
        if (level < 3 || round === 0) expect(labels[0]).toBe(1);
      });
    });
  });
  it('count in steps, forwards and backwards, and stay readable', () => {
    const seen = new Set<number>();
    eachGame({ mode: 'steps' }, (rounds) => {
      for (const { labels, step } of rounds) {
        seen.add(step!);
        expect(labels.every((label, i) => i === 0 || Number(label) - Number(labels[i - 1]) === step)).toBe(true);
        expect(Math.min(...labels.map(Number))).toBeGreaterThan(0);
        expect(Number(labels[0]) % Math.abs(step!)).toBe(0);
        if (labels.length > 20) expect(Math.max(...labels.map(Number))).toBeLessThan(100);
      }
    });
    expect([...seen].toSorted((a, b) => a - b)).toEqual([-1, 2, 3, 4, 5, 6, 10]);
  });
  it('follow the alphabet of the child', () => {
    for (const lang of ['en', 'fr', 'ar'] as const) {
      eachGame({ mode: 'letters' }, (rounds) => {
        for (const { labels, picture } of rounds) {
          expect(labels).toHaveLength(LIST[picture].dots);
          expect(ALPHABETS[lang]).toContain(labels.join('').toUpperCase());
        }
      }, lang);
    }
    expect([...ALPHABETS.ar]).toHaveLength(28);
    expect(letterName('ب', ALPHABETS.ar, 'ar')).toBe('بَاء');
    expect(letterName('ي', ALPHABETS.ar, 'ar')).toBe('يَاء');
    expect(letterName('g', ALPHABETS.en, 'en')).toBe('G');
  });
  it('never mix a capital I with a small L, which look the same', () => {
    const seen = new Set<string>();
    eachGame({ mode: 'letters', levels: { 3: { letters: 'mixed' } } }, (rounds, level) => {
      if (level === 3) rounds.forEach(({ labels }) => labels.forEach((label) => seen.add(String(label))));
    });
    expect([seen.has('I'), seen.has('l'), seen.has('i'), seen.has('L')]).toEqual([false, false, true, true]);
    expect(seen.has('k') && seen.has('K')).toBe(true);
  });
  it('begin with the chosen picture, and use only chosen ones', () => {
    for (let seed = 1; seed < 20; seed++) expect(plan({ mode: 'next', first: 'star' }, seed)[0].picture).toBe('star');
    // A game that is called "A star from dots" has a star on every level, and then the pictures of this level.
    for (const level of LEVELS) {
      const [star, ...others] = plan({ mode: 'next', first: 'star' }, 1, level);
      expect(star.picture).toBe('star');
      expect(others.length).toBeGreaterThan(1);
      if (level > 1) for (const { picture } of others) expect(LIST[picture].dots).toBeGreaterThanOrEqual(level === 2 ? 10 : 18);
    }
    expect(new Set(plan({ pictures: ['cat', 'fish', 'nothing'] }, 3).map(({ picture }) => picture))).toEqual(new Set(['cat', 'fish']));
    expect(plan({ pictures: ['cat', 'fish', 'boat'] }, 3, 1, 'en', { shuffle: false, rounds: 3 }).map(({ picture }) => picture).toSorted()).toEqual(['boat', 'cat', 'fish']);
  });
});

describe('what is said', () => {
  it('a child hears in which steps it counts', () => {
    const config = dots.schema.parse({ mode: 'steps' });
    eachGame({ mode: 'steps' }, (rounds, level) => {
      for (const round of rounds) {
        const { en, fr } = dots.instructions(config, level, round);
        const [wordEn, wordFr] = ({ '-1': ['backwards', 'à rebours'], 2: ['twos', 'deux en deux'], 3: ['threes', 'trois en trois'], 4: ['fours', 'quatre en quatre'], 5: ['fives', 'cinq en cinq'], 6: ['sixes', 'six en six'], 10: ['tens', 'dix en dix'] } as Record<string, string[]>)[String(round.step)];
        expect(en).toContain(wordEn);
        expect(fr).toContain(wordFr);
      }
    });
  });
  it('speaks to every child', () => {
    for (const phrase of Object.values(S)) expect(phraseProblems(phrase), phrase.en).toEqual([]);
  });
  it('a teacher is told when the game does something else', () => {
    const warnings = (config: object) => dots.validate(dots.schema.parse(config), undefined as never).map(({ message }) => message.en);
    for (const mode of ['next', 'numbers', 'letters', 'steps']) expect(warnings({ mode })).toEqual([]);
    expect(warnings({ mode: 'steps', levels: { 1: { steps: [] } } })[0]).toContain('counts by 2');
    expect(warnings({ levels: { 3: { min: 28, max: 30 } } })[0]).toContain('no picture has 28 to 30');
    expect(warnings({ pictures: ['cat'], levels: { 2: { rounds: 4 } } }).some((en) => en!.startsWith('Level 2: fewer'))).toBe(true);
  });
});

describe('a finger', () => {
  const points = readDots('100,100 140,100');
  const board = { dots: points, size: 24, reach: 32 };
  it('between two dots means the one whose turn it is', () => {
    expect(dotAt(board, { x: 122, y: 100 }, 0)).toBe(0);
    expect(dotAt(board, { x: 118, y: 100 }, 1)).toBe(1);
  });
  it('on another dot means that one, and far from all of them nothing', () => {
    expect(dotAt(board, { x: 131, y: 100 }, 0)).toBe(1);
    expect(dotAt(board, { x: 100, y: 140 }, 0)).toBeNull();
    expect(dotAt(board, { x: 100, y: 120 }, 2)).toBe(0);
  });
});

describe('typing', () => {
  const numbers = Array.from({ length: 12 }, (_, i) => i + 1);
  it('knows when a number is finished', () => {
    expect(readKey('3', '', numbers, 2)).toEqual({ dot: 2, typed: '' });
    // One could still become ten, unless it is the turn of one.
    expect(readKey('1', '', numbers, 0)).toEqual({ dot: 0, typed: '' });
    expect(readKey('1', '', numbers, 10)).toEqual({ dot: null, typed: '1' });
    expect(readKey('1', '1', numbers, 10)).toEqual({ dot: 10, typed: '' });
    expect(readKey('٣', '', numbers, 2)).toEqual({ dot: 2, typed: '' });
    // A wrong number is an answer too.
    expect(readKey('7', '', numbers, 2)).toEqual({ dot: 6, typed: '' });
    expect(readKey('0', '', numbers, 2)).toEqual({ dot: null, typed: '' });
  });
  it('knows letters of both alphabets', () => {
    expect(readKey('b', '', ['A', 'B', 'c'], 0).dot).toBe(1);
    expect(readKey('C', '', ['A', 'B', 'c'], 0).dot).toBe(2);
    expect(readKey('أ', '', ['ا', 'ب'], 0).dot).toBe(0);
  });
});

it('on paper, no number lies on a dot or on another number', () => {
  for (const id of PICTURE_IDS) {
    const { width, height, dots: line } = PICTURES[id];
    const zoom = Math.min(148 / width, (LIST[id].dots > 14 ? 162 : 72) / height);
    const points = readDots(line);
    const places = placeLabels(points, 5 / zoom, 1.3 / zoom);
    places.forEach((place, i) => {
      const { x, y } = place;
      for (const dot of points) expect(Math.hypot(dot.x - x, dot.y - y) * zoom, `${id} ${i}`).toBeGreaterThan(3.9);
      for (const other of places.slice(i + 1)) expect(Math.max(Math.abs(other.x - x) / 1.5, Math.abs(other.y - y)) * zoom, `${id} ${i}`).toBeGreaterThan(3.6);
    });
  }
});
