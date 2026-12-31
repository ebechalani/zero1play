import { pitchClass } from './music/theory.ts';
import { impactLoudness, peak, toGain } from './synth/loudness.ts';
import { createRoom, type Stereo } from './synth/room.ts';
import { TIMBRES, type TimbreName } from './synth/timbres.ts';
import { breathe, envelope, SAMPLE_RATE, slide, type Samples } from './synth/tone.ts';
import type { SfxName } from './types.ts';

/*
 * The sound effects, written like tiny pieces of music. All of them use C major,
 * and mostly its five gentlest notes, so sounds that overlap still get along.
 * Pitches are MIDI numbers: 60 is middle C, 72 the C above it.
 */

/** What a recipe can draw with. Times are in seconds, `force` is 0 to 1, `pan` -1 to 1. */
interface Sketch {
  note(timbre: TimbreName, pitch: number, at: number, force: number, seconds?: number, pan?: number): void;
  /** A round drop of sound that slides between two pitches. */
  bubble(from: number, to: number, at: number, seconds: number, force: number): void;
  /** A breeze that moves between two pitches. */
  air(from: number, to: number, at: number, seconds: number, force: number): void;
}

interface Recipe {
  /** Loudness compared with the others, in decibels. Sounds that repeat all the time are quieter. */
  level: number;
  /** How much of the room can be heard. */
  room: number;
  /** Versions that differ a little, so that repeated taps do not get annoying. */
  versions: number;
  draw(sketch: Sketch, version: number): void;
}

const RECIPES: Record<SfxName, Recipe> = {
  tap: {
    level: -5,
    room: 0.05,
    versions: 4,
    draw: ({ note }, v) => note('tok', [76, 79, 74, 81][v], 0, 0.6),
  },
  pick: {
    level: -4,
    room: 0.08,
    versions: 3,
    draw({ note, bubble }, v) {
      bubble([60, 62, 64][v], [76, 79, 81][v], 0, 0.09, 0.8);
      note('tok', [84, 86, 88][v], 0.07, 0.3);
    },
  },
  drop: {
    level: -3,
    room: 0.1,
    versions: 3,
    draw({ note, bubble }, v) {
      bubble([74, 76, 72][v], [62, 64, 60][v], 0, 0.06, 0.4);
      note('tok', [67, 69, 64][v], 0.035, 0.9);
      note('handdrum', 48, 0.035, 0.4);
    },
  },
  flip: {
    level: -5,
    room: 0.08,
    versions: 3,
    draw({ note, air }, v) {
      air(84, 98, 0, 0.12, 0.7);
      note('tok', [84, 81, 79][v], 0.09, 0.5);
    },
  },
  correct: {
    level: 0,
    room: 0.2,
    versions: 3,
    draw({ note }, v) {
      const chord = [[72, 76, 79], [76, 79, 84], [67, 72, 76]][v];
      chord.forEach((pitch, i) => note('marimba', pitch, i * 0.085, 0.7 + i * 0.1));
      note('celesta', chord[2] + 12, 0.17, 0.55);
    },
  },
  // A small step back and a hop forward: "almost, go on!". It ends on an open note, like a question.
  retry: {
    level: -2,
    room: 0.18,
    versions: 2,
    draw({ note }, v) {
      const line = [[64, 62, 67], [69, 67, 72]][v];
      line.forEach((pitch, i) => note('marimba', pitch, i * 0.15, i === 2 ? 0.6 : 0.5));
      note('keys', line[2], 0.3, 0.35, 0.35);
    },
  },
  round: {
    level: 0.5,
    room: 0.25,
    versions: 2,
    draw({ note }, v) {
      const run = [[67, 72, 76, 79], [72, 76, 79, 84]][v];
      run.forEach((pitch, i) => note('marimba', pitch, i * 0.075, 0.65 + i * 0.05));
      note('bass', 48, 0.225, 0.4, 0.5);
      note('celesta', run[3] + 5, 0.32, 0.6);
      note('celesta', run[3] + 9, 0.39, 0.5);
    },
  },
  // Up the chord, then home over F and G: a real little fanfare with a proper ending.
  win: {
    level: 1.5,
    room: 0.25,
    versions: 1,
    draw({ note }) {
      const melody: [pitch: number, at: number, seconds: number][] = [
        [67, 0, 0.09], [72, 0.12, 0.09], [76, 0.24, 0.09], [81, 0.36, 0.2], [83, 0.6, 0.2], [84, 0.84, 0.6],
      ];
      for (const [pitch, at, seconds] of melody) {
        note('trumpet', pitch, at, 0.85, seconds, 0.1);
        note('marimba', pitch, at, 0.7, 0.4, -0.2);
      }
      const chords: [pitches: number[], bass: number, at: number, seconds: number][] = [
        [[64, 67], 48, 0, 0.3], [[65, 69, 72], 41, 0.36, 0.2], [[67, 71, 74], 43, 0.6, 0.2], [[67, 72, 76, 79], 48, 0.84, 0.6],
      ];
      for (const [pitches, bass, at, seconds] of chords) {
        for (const pitch of pitches) note('trumpet', pitch, at, 0.4, seconds, -0.15);
        note('bass', bass, at, 0.7, seconds);
      }
      [67, 69, 72, 74, 76, 79, 81].forEach((pitch, i) => note('harp', pitch, 0.6 + i * 0.034, 0.45, 0.5, -0.6 + i * 0.18));
      note('handdrum', 45, 0.84, 0.7);
      [96, 91, 100].forEach((pitch, i) => note('glock', pitch, 0.85 + i * 0.09, 0.4, 0.6, 0.4 - i * 0.3));
    },
  },
  star: {
    level: 0,
    room: 0.3,
    versions: 2,
    draw({ note }, v) {
      note('celesta', 84, 0, 0.7);
      note('glock', 88, 0.06, 0.6);
      note('glock', [91, 96][v], 0.13, 0.45);
    },
  },
  whoosh: {
    level: -5,
    room: 0.15,
    versions: 3,
    draw({ air }, v) {
      const top = [91, 93, 89][v];
      air(67, top, 0, 0.26, 0.8);
      air(top, 72, 0.13, 0.3, 0.8);
    },
  },
  step: {
    level: -5,
    room: 0.06,
    versions: 2,
    draw({ note }, v) {
      note('tok', [67, 72][v], 0, 0.7);
      note('tick', [84, 88][v], 0.045, 0.25);
    },
  },
  turn: {
    level: -5,
    room: 0.06,
    versions: 2,
    draw({ note, bubble }, v) {
      bubble([67, 69][v], [72, 74][v], 0, 0.12, 0.35);
      note('tok', 76, 0, 0.45);
      note('tok', 79, 0.08, 0.6);
    },
  },
  bump: {
    level: -2,
    room: 0.12,
    versions: 2,
    draw({ note, bubble }, v) {
      note('handdrum', [50, 48][v], 0, 0.7);
      bubble([72, 69][v], [60, 57][v], 0, 0.15, 0.7);
      note('tok', [64, 60][v], 0.01, 0.6);
    },
  },
  collect: {
    level: -1,
    room: 0.2,
    versions: 3,
    draw({ note }, v) {
      const [first, second] = [[79, 84], [81, 86], [76, 84]][v];
      note('kalimba', first, 0, 0.7);
      note('kalimba', second, 0.07, 0.8);
      note('glock', second + 12, 0.07, 0.25);
    },
  },
  unlock: {
    level: 1,
    room: 0.35,
    versions: 1,
    draw({ note }) {
      const run = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
      run.forEach((pitch, i) => note('harp', pitch, i * 0.048, 0.5 + i * 0.03, undefined, i * 0.12 - 0.6));
      [84, 88, 91].forEach((pitch, i) => note('celesta', pitch, 0.53 + i * 0.02, 0.6));
      note('glock', 96, 0.62, 0.45, undefined, 0.3);
      note('bass', 48, 0.53, 0.5, 0.6);
    },
  },
  hint: {
    level: -2,
    room: 0.4,
    versions: 2,
    draw({ note }, v) {
      const line = [[74, 81, 88], [79, 86, 93]][v];
      line.forEach((pitch, i) => note('glass', pitch, i * 0.13, 0.7 - i * 0.1));
    },
  },
  open: {
    level: -4,
    room: 0.12,
    versions: 1,
    draw({ note, air }) {
      air(72, 86, 0, 0.16, 0.25);
      note('harp', 72, 0.02, 0.6, 0.12);
      note('harp', 79, 0.09, 0.7, 0.15);
    },
  },
  close: {
    level: -4,
    room: 0.12,
    versions: 1,
    draw({ note, air }) {
      air(84, 69, 0, 0.16, 0.25);
      note('harp', 79, 0, 0.6, 0.1);
      note('harp', 72, 0.075, 0.6, 0.15);
    },
  },
  count: {
    level: -1,
    room: 0.15,
    versions: 1,
    draw({ note }) {
      note('marimba', 72, 0, 0.8);
      note('celesta', 84, 0, 0.3);
    },
  },
};

export const versionsOf = (name: SfxName) => RECIPES[name].versions;

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
/** Moves a pitch and settles on the nearest note of C major, so shifted effects stay in tune with everything else. */
export function tune(pitch: number, shift: number): number {
  const wish = pitch + shift;
  if (shift === 0) return wish;
  for (let distance = 0; distance < 2; distance++) {
    if (MAJOR.includes(pitchClass(wish + distance))) return wish + distance;
    if (MAJOR.includes(pitchClass(wish - distance))) return wish - distance;
  }
  return wish;
}

/** Loudness of an effect whose `level` is 0, and the highest peak any of them may have. */
const REFERENCE_LUFS = -16;
const MAX_PEAK = 0.75;
/** How loud an effect is meant to be, in LUFS. */
export const wantedLoudness = (name: SfxName) => REFERENCE_LUFS + RECIPES[name].level;

/** One of the sounds that an effect is made of. */
export interface Stroke {
  at: number;
  /** It takes no longer than this. */
  seconds: number;
  pan: number;
  /** Makes the sound in an empty array and returns how many samples of it can be heard. */
  fill(out: Samples): number;
}

/** Reads a recipe. Nothing is computed yet. */
function strokesOf(name: SfxName, version: number, shift: number, rate: number): Stroke[] {
  const strokes: Stroke[] = [];
  const hz = (pitch: number) => 440 * 2 ** ((pitch + shift - 69) / 12);
  RECIPES[name].draw(
    {
      note(timbre, pitch, at, force, seconds = 0.5, pan = 0) {
        const { play, release } = TIMBRES[timbre];
        strokes.push({ at, seconds: seconds + release, pan, fill: (out) => play(out, rate, tune(pitch, shift), seconds, force) });
      },
      bubble(from, to, at, seconds, force) {
        const fill = (out: Samples) => {
          const used = slide(out, rate, hz(from), hz(to), seconds, seconds * 2.2, force);
          envelope(out.subarray(0, used), rate, 0.006, seconds, seconds);
          return used;
        };
        strokes.push({ at, seconds: seconds * 2.5, pan: 0, fill });
      },
      air(from, to, at, seconds, force) {
        const fill = (out: Samples) => {
          breathe(out, rate, { from: hz(from), to: hz(to), focus: 1.4, level: force, offset: version * 5000 });
          envelope(out, rate, seconds * 0.45, seconds * 0.45, seconds * 0.55);
          return out.length;
        };
        strokes.push({ at, seconds, pan: 0, fill });
      },
    },
    version,
  );
  return strokes;
}

/** Computes one effect. `shift` moves it by semitones along the scale. */
export const drawEffect = (name: SfxName, version = 0, shift = 0, rate = SAMPLE_RATE) =>
  render(strokesOf(name, version, shift, rate), RECIPES[name].room, wantedLoudness(name), rate);

/**
 * Mixes some sounds in a room. The result is as loud as it is meant to be, whatever it
 * is made of, and starts and ends in silence. The generator pauses after every small
 * piece of work.
 */
export function* render(sounds: readonly Stroke[], room: number, loudness: number, rate: number): Generator<void, Stereo> {
  const strokes = sounds.map((stroke) => ({ ...stroke, start: Math.round(stroke.at * rate), size: Math.round(stroke.seconds * rate) }));
  // The room answers a hundredth of a second later and rings on for a moment.
  const delay = 2 * Math.round(rate / 200);
  const withRoom = (end: number) => 2 * Math.round((end + room * 1.5 * rate) / 2) + delay;

  // All effects are computed in a row. With no more memory than they need, the browser rarely has to stop and tidy up.
  const length = withRoom(Math.max(...strokes.map(({ start, size }) => start + size)));
  const sound: Stereo = { left: new Float32Array(length), right: new Float32Array(length) };
  const distant = new Float32Array(length);
  const scratch = new Float32Array(Math.max(...strokes.map(({ size }) => size)));
  let end = 0;
  for (const { start, size, pan, fill } of strokes) {
    const tone = scratch.subarray(0, size).fill(0);
    const used = fill(tone);
    const angle = ((pan + 1) * Math.PI) / 4;
    const [left, right] = [Math.cos(angle), Math.sin(angle)];
    for (let i = 0; i < used; i++) {
      sound.left[start + i] += tone[i] * left;
      sound.right[start + i] += tone[i] * right;
      distant[start + i] += tone[i] * room;
    }
    end = Math.max(end, start + used);
    yield;
  }

  const total = withRoom(end);
  const addRoom = createRoom(rate, 0.7);
  for (let from = 0; from < total - delay; from += 6000) {
    addRoom(distant, sound, from, Math.min(total - delay, from + 6000), delay);
    yield;
  }
  return yield* master(sound, total, loudness, rate);
}

/** Cuts the silence after the sound, brings it to its loudness and lets it end softly. */
function* master({ left, right }: Stereo, end: number, loudness: number, rate: number): Generator<void, Stereo> {
  const sides = [left.subarray(0, end), right.subarray(0, end)] as const;
  const wanted = toGain(loudness - impactLoudness(sides, rate));
  yield;
  const gain = Math.min(wanted, MAX_PEAK / peak(sides));
  const fade = Math.round(Math.min(0.15, (end / rate) * 0.4) * rate);
  for (const side of sides) {
    for (let i = 0; i < end; i++) side[i] *= gain;
    for (let i = 1; i <= fade; i++) side[end - i] *= ((i - 1) / fade) ** 2;
  }
  return { left: sides[0], right: sides[1] };
}
