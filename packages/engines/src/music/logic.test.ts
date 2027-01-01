import { createRng, zActivity, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { music, type MusicRound, type RoundOf, type MusicMode } from './logic.ts';
import { countBeats, judge, landingsOf, readRhythm, RHYTHMS } from './rhythm.ts';
import { linesFor, readTune, SONGS, songsFor, tuneOf, TUNES } from './tunes.ts';

const RULES = zActivity.shape.rules.parse(undefined);
const LEVELS: Difficulty[] = [1, 2, 3];
const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);

function plan<Mode extends MusicMode>(mode: Mode, difficulty: Difficulty, seed = 1, more: object = {}, rules: object = {}): RoundOf<Mode>[] {
  const context = { lang: 'en', numerals: 'western', difficulty, rules: { ...RULES, ...rules }, rng: createRng(seed), catalog: { resources: [] }, resource: () => undefined } as unknown as PlanContext;
  return music.plan(music.schema.parse({ mode, ...more }), context) as MusicRound[] as RoundOf<Mode>[];
}
const shuffled = (difficulty: Difficulty, run: (seed: number, difficulty: Difficulty) => void) => SEEDS.forEach((seed) => run(seed, difficulty));

describe('a tune to play back', () => {
  it.each(LEVELS)('stays on the bars and has no note three times in a row (level %i)', (level) =>
    shuffled(level, (seed) => {
      for (const { bars, tune, start, lights } of plan('echo', level, seed)) {
        expect(tune.every((pitch) => bars.includes(pitch))).toBe(true);
        expect(tune.some((pitch, i) => pitch === tune[i + 1] && pitch === tune[i + 2])).toBe(false);
        expect(tune[0]).not.toBe(tune[1]);
        expect(start).toBeLessThanOrEqual(tune.length);
        expect(lights).toBe(level === 3 ? 2 : tune.length);
      }
    }),
  );
  it('gets longer from round to round, and from level to level', () => {
    const lengths = LEVELS.map((level) => plan('echo', level).map(({ tune }) => tune.length));
    for (const row of lengths) expect(row).toEqual(row.toSorted((a, b) => a - b));
    expect(lengths.map((row) => row.at(-1))).toEqual([3, 5, 7]);
    expect(LEVELS.map((level) => plan('echo', level)[0]!.bars.length)).toEqual([4, 6, 8]);
  });
});

describe('names of notes', () => {
  it('asks five notes, one octave, and then both clefs', () => {
    const asked = (level: Difficulty) => SEEDS.flatMap((seed) => plan('names', level, seed));
    expect(Math.max(...asked(1).flatMap(({ pitches }) => pitches))).toBe(67);
    expect(Math.max(...asked(2).flatMap(({ pitches }) => pitches))).toBe(72);
    expect(new Set(plan('names', 3).map(({ clef }) => clef))).toEqual(new Set(['treble', 'bass']));
    expect(plan('names', 2, 1, { levels: { 2: { clefs: 'bass' } } }).every(({ clef }) => clef === 'bass')).toBe(true);
  });
  it.each(LEVELS)('can always be answered, and never asks the same twice in a row (level %i)', (level) =>
    shuffled(level, (seed) => {
      for (const { pitches, choices } of plan('names', level, seed)) {
        expect(pitches.every((pitch, i) => pitch !== pitches[i + 1])).toBe(true);
        expect(pitches.every((pitch) => choices.some((choice) => choice % 12 === pitch % 12))).toBe(true);
      }
    }),
  );
});

describe('tunes to read', () => {
  it('reads letters, octaves, sharps and lengths', () => {
    expect(readTune('C F#:2 b:0.5 c')).toEqual([{ pitch: 60, beats: 1 }, { pitch: 66, beats: 2 }, { pitch: 83, beats: 0.5 }, { pitch: 72, beats: 1 }]);
  });
  it('has enough of them for each level, and all fit on the piano', () => {
    for (const level of LEVELS) expect(TUNES.filter((tune) => tune.level === level).length).toBeGreaterThanOrEqual(8);
    for (const { notes, level } of TUNES) {
      expect(notes.length).toBeGreaterThanOrEqual(3);
      expect(notes.length).toBeLessThanOrEqual([5, 6, 8][level - 1]!);
      expect(notes.every(({ pitch }) => pitch >= 60 && pitch <= (level === 1 ? 69 : 72))).toBe(true);
    }
  });
  it('plays only the chosen songs, whatever the level', () => {
    for (const song of SONGS) for (const level of LEVELS) for (const most of [2, 5, 8]) expect(songsFor([song], level, most).flat().every((tune) => tune.song === song)).toBe(true);
  });
  it('keeps to the number of notes that a teacher allows, if there is anything so short', () => {
    for (const level of LEVELS) expect(songsFor([], level, 5).flat().every(({ notes }) => notes.length <= 5)).toBe(true);
  });
  it('plays the shortest lines when nothing is as short as the teacher wishes', () => {
    for (const song of SONGS) {
      const least = Math.min(...TUNES.filter((tune) => tune.song === song).map(({ notes }) => notes.length));
      for (const level of LEVELS) expect(songsFor([song], level, 2).flat().every(({ notes }) => notes.length === least)).toBe(true);
    }
  });
  it('ends a song with its last line, also when there is no time for all of it', () => {
    const lines = TUNES.filter(({ song, level }) => song === 'twinkle' && level === 3);
    expect(linesFor(lines, 4).map(({ id }) => id)).toEqual(['twinkle-3-1', 'twinkle-3-2', 'twinkle-3-3', 'twinkle-3-6']);
    expect(linesFor(lines, 9)).toEqual(lines);
    expect(linesFor(lines, 1)).toEqual([lines[0]]);
  });
  it.each(LEVELS)('is one whole song, whose last round knows all its lines (level %i)', (level) =>
    shuffled(level, (seed) => {
      const rounds = plan('read', level, seed);
      expect(new Set(rounds.map(({ tuneId }) => tuneId.slice(0, -2))).size).toBe(1);
      expect(rounds.map(({ song }) => song)).toEqual([undefined, undefined, undefined, rounds.map(({ tuneId }) => tuneId)]);
      expect(tuneOf(rounds.at(-1)!.tuneId).notes.at(-1)!.pitch % 12).toBe({ 'frere-jacques-1': 7, 'own-3': 2 }[rounds[0]!.tuneId.slice(0, -2)] ?? 0);
    }),
  );
  it('goes on with another song when a teacher wants more rounds', () => {
    for (const rounds of [1, 5, 9, 12]) expect(plan('read', 2, 3, {}, { rounds })).toHaveLength(rounds);
    expect(new Set(plan('read', 1, 3, {}, { rounds: 8 }).map(({ tuneId }) => tuneId)).size).toBe(8);
  });
});

describe('a rhythm', () => {
  const wanted = (pattern: string) => readRhythm(pattern).beats.map(({ at }) => at);
  /** Somebody who plays at this pace, and not quite exactly. */
  const play = (pattern: string, pace: number, wobble = 0) => wanted(pattern).map((at, i) => 5000 + at * pace + (i % 2 === 0 ? wobble : -wobble));

  it('knows where beats and pauses stand', () => {
    expect(readRhythm('Ls.-L')).toEqual({ beats: [{ at: 0, isLong: true }, { at: 2, isLong: false }, { at: 6, isLong: true }], rests: [3.5, 5], units: 8 });
  });
  it('lets the ball land on every beat and in every pause', () => {
    expect(landingsOf('Ls-L')).toEqual([{ at: 0, middle: 1, sign: 'L' }, { at: 2, middle: 2.5, sign: 's' }, { at: 3, middle: 4, sign: '-' }, { at: 5, middle: 6, sign: 'L' }]);
  });
  it('takes rhythms of an easier level when a teacher allows only a few beats', () => {
    const patterns = plan('rhythm', 3, 1, { levels: { 3: { notes: 4, rounds: 6 } } }).map(({ pattern }) => pattern);
    expect(patterns.every((pattern) => RHYTHMS[2].includes(pattern) && countBeats(pattern) <= 4)).toBe(true);
    expect(new Set(patterns).size).toBeGreaterThanOrEqual(3);
    expect(plan('rhythm', 2, 1, { levels: { 2: { notes: 3, rounds: 1 } } })[0]!.pattern).toBe('ssL');
  });
  it('has the promised number of beats', () => {
    expect(RHYTHMS[1].every((pattern) => countBeats(pattern) >= 3 && countBeats(pattern) <= 4)).toBe(true);
    expect(Object.values(RHYTHMS).flat().every((pattern) => countBeats(pattern) <= 8 && /[Ls]$/.test(pattern))).toBe(true);
  });
  it.each(LEVELS)('is right at any speed, also when it is a little uneven (level %i)', (level) => {
    for (const pattern of RHYTHMS[level]) {
      for (const pace of [130, 300, 700]) expect(judge(wanted(pattern), play(pattern, pace, pace * 0.06), level)).toMatchObject({ isRight: true });
    }
  });
  it.each(LEVELS)('is not right when all beats are the same (level %i)', (level) => {
    for (const pattern of RHYTHMS[level].filter((pattern) => new Set(wanted(pattern).slice(1).map((at, i) => at - wanted(pattern)[i]!)).size > 1)) {
      expect(judge(wanted(pattern), wanted(pattern).map((_, i) => i * 400), level).isRight).toBe(false);
    }
  });
  it('is not right when one of two equal waits takes three times as long, even for the youngest', () => {
    expect(judge(wanted('LLL'), [0, 250, 1000], 1).isRight).toBe(false);
    expect(judge(wanted('LLL'), [0, 300, 850], 1).isRight).toBe(true);
  });
  it('shows which beat came at the wrong time, and on which place', () => {
    const { places, fits, isRight } = judge([0, 2, 4, 6], [0, 400, 800, 2200], 1);
    expect(isRight).toBe(false);
    expect(fits).toEqual([true, true, true, false]);
    expect(places[0]).toBe(0);
    expect(places[3]).toBeCloseTo(6);
  });
  it('can be judged when beats are missing', () => {
    expect(judge([0, 2, 4], [100], 1)).toEqual({ isRight: false, places: [0], fits: [true] });
    expect(judge([0, 2, 4], [100, 600], 1).isRight).toBe(false);
  });
});

it('has another piano for free play at every level, so a child may choose the one with six instruments and a recorder', () => {
  expect(new Set(LEVELS.map((level) => JSON.stringify(plan('free', level)))).size).toBe(3);
  expect(music.levelled?.(music.schema.parse({ mode: 'free' })) ?? true).toBe(true);
});
it('can be printed when there are notes to read, and helps in every game that asks something', () => {
  const configs = (['echo', 'free', 'names', 'read', 'rhythm'] as const).map((mode) => music.schema.parse({ mode }));
  expect(configs.map((config) => music.printable!(config))).toEqual([false, false, true, true, false]);
  expect(configs.map((config) => music.help!(config))).toEqual(['answer', 'none', 'answer', 'answer', 'answer']);
});

it('has usual numbers of its own for each way to play', () => {
  const mode = music.settings.find(({ id }) => id === 'mode')!;
  const config = (mode.set as (config: unknown, value: string, level: Difficulty) => unknown)(music.schema.parse({ mode: 'echo', levels: { 1: { notes: 8 } } }), 'read', 1);
  expect(config).toEqual(music.schema.parse({ mode: 'read' }));
});
