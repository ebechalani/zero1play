import { toHz } from '../music/theory.ts';
import { breathe, envelope, sing, slide, stretch, strike, tremble, wave, type Overtone, type Samples, type Vibrato } from './tone.ts';

/*
 * The instruments: small, soft and round, like toys made of wood, glass and
 * felt. Each one is a few numbers taken from how the real thing vibrates.
 */

export interface Timbre {
  /** Bars and bells ring on by themselves; the others stop when their note ends. */
  rings: boolean;
  /** Seconds of sound after the end of the note. */
  release: number;
  /**
   * Adds one note to an empty array and returns how many samples of it can be
   * heard. `force` is 0 to 1; harder also means brighter.
   */
  play(out: Samples, rate: number, pitch: number, seconds: number, force: number): number;
}

interface Struck {
  overtones: (pitch: number) => readonly Overtone[];
  /** Brings all instruments to the same loudness. */
  gain: number;
  attack?: number;
  release?: number;
  /** The short touch of the mallet or finger. */
  knock?: number;
  /** Slow swelling, as in a vibraphone. */
  tremolo?: number;
  rings?: boolean;
}

function struck({ overtones, gain, attack = 0.002, release = 0.35, knock = 0, tremolo = 0, rings = true }: Struck): Timbre {
  return {
    rings,
    release,
    play(out, rate, pitch, seconds, force) {
      const [first, ...others] = overtones(pitch);
      const bright = 0.35 + 0.8 * force;
      const length = strike(out, rate, toHz(pitch), [first, ...others.map(([ratio, level, fade]): Overtone => [ratio, level * bright, fade])], gain * force);
      const tone = out.subarray(0, length);
      if (knock > 0) {
        const touch = tone.subarray(0, Math.round(0.012 * rate));
        breathe(touch, rate, { from: 1800, to: 700, focus: 0.8, level: knock * gain * force * force, offset: pitch * 977 });
      }
      if (tremolo > 0) tremble(tone, rate, 4.6, tremolo);
      envelope(tone, rate, attack, seconds, release);
      return length;
    },
  };
}

/** Higher bars and shorter strings fall silent sooner. */
const shorter = (pitch: number) => 2 ** ((60 - pitch) / 28);
const bar =
  (...overtones: Overtone[]) =>
  (pitch: number): Overtone[] =>
    overtones.map(([ratio, gain, fade]) => [ratio, gain, fade * shorter(pitch)]);

/**
 * A string plucked at `spot` (a fraction of its length). Plucking near the middle
 * is mellow; `roll` says how quickly the overtones get weaker, `fade` how long it rings.
 */
const string =
  (spot: number, roll: number, fade: number) =>
  (pitch: number): Overtone[] => {
    const first = Math.sin(Math.PI * spot);
    return Array.from({ length: 8 }, (_, i): Overtone => {
      const n = i + 1;
      return [n * (1 + 0.00012 * n * n), Math.abs(Math.sin(n * Math.PI * spot)) / first / n ** roll, (fade * shorter(pitch)) / (1 + 0.32 * i)];
    });
  };

interface Steady {
  harmonics: number[];
  gain: number;
  attack: number;
  release: number;
  /** Several players that are never perfectly in tune, in cents. */
  players?: number[];
  vibrato?: Vibrato;
  /** Air around the tone. */
  breath?: number;
}

function steady({ harmonics, gain, attack, release, players = [0], vibrato, breath = 0 }: Steady): Timbre {
  const table = wave(harmonics);
  return {
    rings: false,
    release,
    play(out, rate, pitch, seconds, force) {
      const hz = toHz(pitch);
      const half = out.subarray(0, out.length >> 1);
      players.forEach((cents, i) => sing(half, rate / 2, hz * 2 ** (cents / 1200), table, (gain * force) / Math.sqrt(players.length), (i * 0.37 + pitch * 0.13) % 1, vibrato));
      stretch(out);
      if (breath > 0) breathe(out, rate, { from: hz * 2.2, to: hz * 2, focus: 1.6, level: breath * gain * force, offset: pitch * 977 });
      envelope(out, rate, Math.min(attack, seconds * 0.6), seconds, release);
      return out.length;
    },
  };
}

export const TIMBRES = {
  marimba: struck({ gain: 1.02, knock: 0.6, overtones: bar([1, 1, 1.5], [3.95, 0.24, 0.45], [9.6, 0.06, 0.14]) }),
  xylophone: struck({ gain: 1.3, knock: 0.8, overtones: bar([1, 1, 0.9], [3, 0.28, 0.35], [6.1, 0.1, 0.14]) }),
  vibes: struck({ gain: 0.88, attack: 0.004, tremolo: 0.16, overtones: bar([1, 1, 4.2], [4, 0.17, 1.3], [10, 0.035, 0.3]) }),
  celesta: struck({ gain: 0.88, knock: 0.35, overtones: bar([1, 1, 2.6], [2, 0.26, 1.6], [4, 0.17, 0.9], [7.1, 0.05, 0.25]) }),
  glock: struck({ gain: 0.8, overtones: bar([1, 1, 4], [2.76, 0.17, 1.3], [5.4, 0.05, 0.5]) }),
  musicbox: struck({ gain: 0.92, knock: 0.3, overtones: bar([1, 0.7, 2.8], [1.0022, 0.45, 2.5], [2, 0.18, 1.2], [6.27, 0.09, 0.35]) }),
  kalimba: struck({ gain: 0.98, knock: 0.9, overtones: bar([1, 1, 1.9], [2, 0.09, 0.8], [5.9, 0.15, 0.25]) }),
  glass: struck({ gain: 0.78, attack: 0.03, release: 0.8, overtones: bar([1, 1, 4.5], [2.003, 0.4, 3], [3.01, 0.18, 1.8], [4.9, 0.07, 0.8]) }),
  chip: struck({ gain: 1.4, attack: 0.004, release: 0.08, overtones: bar([1, 1, 0.8], [3, 0.19, 0.6], [5, 0.08, 0.45], [7, 0.04, 0.35]) }),
  keys: struck({ gain: 0.8, attack: 0.004, release: 0.18, rings: false, overtones: bar([1, 1, 3.6], [2, 0.3, 2], [3, 0.1, 1.2], [7, 0.08, 0.25]) }),
  bass: struck({ gain: 1.02, attack: 0.006, release: 0.12, rings: false, knock: 0.25, overtones: bar([1, 0.7, 1.5], [2, 0.7, 1.1], [3, 0.42, 0.7], [4, 0.2, 0.5], [5, 0.1, 0.3]) }),
  harp: struck({ gain: 0.85, knock: 0.25, release: 0.4, overtones: string(0.36, 1.3, 2.6) }),
  guitar: struck({ gain: 0.8, knock: 0.5, release: 0.25, overtones: string(0.24, 1.25, 2) }),
  ukulele: struck({ gain: 1, knock: 0.6, release: 0.15, overtones: string(0.27, 1.2, 1.1) }),
  pizzicato: struck({ gain: 1.3, knock: 0.6, release: 0.1, overtones: string(0.31, 1.3, 0.65) }),

  flute: steady({ gain: 0.6, attack: 0.07, release: 0.16, harmonics: [1, 0.34, 0.17, 0.07, 0.03], vibrato: { hz: 4.7, cents: 11, delay: 0.3 }, breath: 0.12 }),
  strings: steady({ gain: 0.6, attack: 0.5, release: 0.8, harmonics: [1, 0.55, 0.38, 0.26, 0.17, 0.1, 0.06], players: [-7, 1, 6] }),
  horns: steady({ gain: 0.6, attack: 0.25, release: 0.5, harmonics: [1, 0.7, 0.5, 0.32, 0.18, 0.09], players: [-3, 4] }),
  glasspad: steady({ gain: 0.38, attack: 0.7, release: 1.1, harmonics: [1, 0.14, 0.26, 0.05, 0.1, 0.03], players: [-5, 0, 5] }),

  /** A small wooden toy put down on a table. */
  tok: struck({ gain: 1.6, attack: 0.0015, release: 0.08, knock: 0.5, overtones: bar([1, 1, 0.34], [2.71, 0.22, 0.12], [5.2, 0.05, 0.05]) }),
  /** A toy trumpet, played with a smile and not too loud. */
  trumpet: steady({ gain: 0.6, attack: 0.03, release: 0.14, harmonics: [1, 0.8, 0.6, 0.38, 0.22, 0.12, 0.06], players: [-4, 3] }),
  tick: struck({ gain: 2, attack: 0.001, release: 0.02, knock: 0.6, overtones: bar([1, 1, 0.09], [1.72, 0.4, 0.05]) }),
  woodblock: struck({ gain: 1.6, attack: 0.001, release: 0.03, knock: 0.7, overtones: bar([1, 1, 0.2], [1.53, 0.45, 0.12], [2.41, 0.18, 0.07]) }),
  handdrum: {
    rings: true,
    release: 0.1,
    play(out, rate, pitch, seconds, force) {
      const hz = toHz(pitch);
      const length = slide(out, rate, hz * 1.5, hz, 0.05, 0.45, force);
      slide(out, rate, hz * 2.5, hz * 2.2, 0.05, 0.16, force * 0.35);
      const touch = out.subarray(0, Math.round(0.03 * rate));
      breathe(touch, rate, { from: 900, to: 300, focus: 0.7, level: 0.4 * force });
      envelope(out.subarray(0, length), rate, 0.002, seconds, 0.1);
      return length;
    },
  },
  shaker: {
    rings: true,
    release: 0.02,
    play(out, rate, pitch, _seconds, force) {
      const sound = out.subarray(0, Math.round(0.085 * rate));
      breathe(sound, rate, { from: toHz(pitch) * 9, to: toHz(pitch) * 8, focus: 1.1, level: 1.5 * force, offset: Math.round(force * 40_000) });
      envelope(sound, rate, 0.03, 0.035, 0.05);
      return sound.length;
    },
  },
} satisfies Record<string, Timbre>;

export type TimbreName = keyof typeof TIMBRES;
