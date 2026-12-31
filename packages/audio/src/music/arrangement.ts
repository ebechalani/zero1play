import type { TimbreName } from '../synth/timbres.ts';
import type { Key } from './theory.ts';

/** One player of the little band. */
export interface Part {
  timbre: TimbreName;
  /** Loudness. 1 is as loud as a solo. */
  level: number;
  /** -1 is left, 1 is right. */
  pan?: number;
  /** How far away it stands: the share of its sound that goes into the room. */
  room?: number;
  /** The share that comes back as an echo in time with the music. */
  echo?: number;
}
export interface RangedPart extends Part {
  /** Lowest and highest pitch. */
  low: number;
  high: number;
}
export interface PatternPart extends RangedPart {
  patterns: string[];
}
export type MelodyPart = RangedPart;

/**
 * The recipe for one endless piece of music. The composer turns it into notes.
 *
 * Patterns have one character per slot (an eighth note), or two for sixteenths:
 * `-` holds a note and a dot is silence.
 * - chords: `0` to `5` pick single notes from low to high, `c` plays them together
 * - bass: `r` root, `f` fifth, `o` octave, `t` third, `a` a step towards the next chord
 * - rhythm: `x` soft, `X` firm
 * - motifs: `5` is a note of the chord, `6` one scale step above it, `4` one below
 */
export interface Arrangement {
  /**
   * All keys contain the notes C D E G A, which the sound effects are made of.
   * Whatever a child taps, it fits the music.
   */
  key: Key;
  /** Beats per minute. */
  tempo: number;
  /** Slots in a bar and in a beat: 8 and 2 march, 6 and 2 waltz, 6 and 3 sway. */
  slots: 6 | 8;
  beat: 2 | 3;
  /** How late the off-beats come, as a share of a slot. */
  swing?: number;
  /** Brings all pieces to the same loudness, about -20 LUFS. Measured with tools/audio-check.mjs. */
  level: number;
  /** Seconds a clap would ring in this place. */
  space: number;
  /** Four chords that lead away from home, and four that come back. */
  questions: string[];
  answers: string[];
  pad?: RangedPart;
  bass: PatternPart;
  chords: PatternPart;
  melody: MelodyPart;
  /** Takes over the melody from time to time. */
  second?: MelodyPart;
  /** Scale steps the melody may use. All seven when missing. */
  melodySteps?: number[];
  motifs: string[];
  endings: string[];
  sparkle?: RangedPart;
  rhythm?: (Part & { pitch: number; patterns: string[] })[];
}

const C = 0;
const D = 2;
const F = 5;
const G = 7;
const A = 9;
/** The five steps that always sound good together. */
const PENTATONIC = [0, 1, 2, 4, 5];

export const ARRANGEMENTS = {
  /** A warm welcome: strings, marimba and a small celesta. */
  home: {
    key: { tonic: C, mode: 'ionian' },
    tempo: 84,
    slots: 8,
    beat: 2,
    level: 0.52,
    space: 1.3,
    questions: ['I vi IV V', 'I V/3 vi IV', 'I iii IV Vsus', 'vi IV I/3 V', 'I IV I/3 V'],
    answers: ['IV V7 I I9', 'ii7 V7 I I', 'vi ii7 V7 I', 'IV I/3 V7 I', 'iii IV V7 I9'],
    pad: { timbre: 'strings', level: 0.4, low: 53, high: 70, room: 0.3 },
    bass: { timbre: 'bass', level: 0.6, low: 36, high: 50, patterns: ['r-----f-', 'r---f---', 'r-------', 'r-----a-'] },
    chords: { timbre: 'marimba', level: 0.5, low: 57, high: 74, pan: -0.3, room: 0.2, patterns: ['0.2.1.2.', '0.1.2.1.', '0.12.1..', '0..12.1.'] },
    melody: { timbre: 'celesta', level: 0.8, low: 69, high: 86, pan: 0.2, room: 0.3 },
    second: { timbre: 'flute', level: 0.6, low: 67, high: 81, pan: 0.15, room: 0.35 },
    motifs: ['5---6-7-', '7-6-5---', '5--67---', '8---7-5-', '..5-6-7-', '5-7-6---'],
    endings: ['5-------', '6-5-----', '7---5---'],
    sparkle: { timbre: 'glock', level: 0.35, low: 84, high: 96, pan: 0.5, room: 0.4 },
  },

  /** Curious blips and bright glass, in a scale that always looks upwards. */
  'computer-island': {
    key: { tonic: C, mode: 'lydian' },
    tempo: 96,
    slots: 8,
    beat: 2,
    level: 0.58,
    space: 1,
    questions: ['I II I V', 'I V/3 II V', 'I iii II V', 'vi II I V', 'I II vi II'],
    answers: ['II V I I9', 'iii II I I9', 'V II I I', 'vi V I I9', 'II iii V I'],
    pad: { timbre: 'glasspad', level: 0.35, low: 55, high: 72, room: 0.3 },
    bass: { timbre: 'bass', level: 0.6, low: 36, high: 50, patterns: ['r--r--f-', 'r---f-o-', 'r-----r-', 'r--f--a-'] },
    chords: { timbre: 'chip', level: 0.45, low: 60, high: 77, pan: -0.35, room: 0.15, echo: 0.25, patterns: ['0.12.1.2', '0.2.13.1', '01.2.1.2', '0..2.31.'] },
    melody: { timbre: 'kalimba', level: 0.8, low: 67, high: 86, pan: 0.2, room: 0.25, echo: 0.15 },
    second: { timbre: 'chip', level: 0.6, low: 69, high: 84, pan: 0.25, room: 0.2, echo: 0.3 },
    motifs: ['5-7-8---', '5-6-7-5-', '8-7--6--', '5--5-7--', '..7-6-5-', '7-8-5---'],
    endings: ['5-------', '7-5-----', '5---....'],
    sparkle: { timbre: 'glock', level: 0.3, low: 84, high: 98, pan: 0.5, room: 0.35, echo: 0.3 },
    rhythm: [{ timbre: 'tick', pitch: 84, level: 0.25, pan: 0.3, room: 0.1, patterns: ['..x...x.', '..x..xx.', '..x...x.'] }],
  },

  /** A small royal waltz with harp and bells. */
  'number-kingdom': {
    key: { tonic: F, mode: 'ionian' },
    tempo: 100,
    slots: 6,
    beat: 2,
    level: 0.465,
    space: 1.5,
    questions: ['I vi ii7 V', 'I I/3 IV V', 'I iii vi V', 'IV I/3 ii V', 'I V/3 vi V'],
    answers: ['IV V7 I I', 'ii7 V7 I I9', 'vi ii7 V7 I', 'I/3 IV V7 I', 'IV I/3 V7 I'],
    pad: { timbre: 'horns', level: 0.35, low: 53, high: 70, pan: 0.1, room: 0.35 },
    bass: { timbre: 'pizzicato', level: 0.6, low: 36, high: 50, patterns: ['r-....', 'r-..f-', 'r-....', 'r-..a-'] },
    chords: { timbre: 'harp', level: 0.55, low: 57, high: 74, pan: -0.3, room: 0.3, patterns: ['..1.2.', '0.1.2.', '..c.c.', '0.123.', '012.1.'] },
    melody: { timbre: 'glock', level: 0.65, low: 72, high: 89, pan: 0.2, room: 0.35 },
    second: { timbre: 'flute', level: 0.6, low: 67, high: 82, pan: 0.2, room: 0.35 },
    motifs: ['5---6-', '7---5-', '5-6-7-', '8---7-', '5-7-6-', '7--65-', '5-----'],
    endings: ['5-----', '6-5---', '5---..'],
    sparkle: { timbre: 'celesta', level: 0.35, low: 84, high: 96, pan: 0.5, room: 0.4 },
  },

  /** A flute between tall trees, swaying in six. */
  'letter-forest': {
    key: { tonic: D, mode: 'dorian' },
    tempo: 56,
    slots: 6,
    beat: 3,
    level: 0.42,
    space: 1.8,
    questions: ['i IV i VII', 'i III VII IV', 'i v i IV', 'i ii III IV', 'III VII i IV'],
    answers: ['IV VII i i7', 'III IV i i', 'VII IV i i7', 'v IV i i', 'III VII v i'],
    pad: { timbre: 'strings', level: 0.35, low: 53, high: 69, room: 0.4 },
    bass: { timbre: 'bass', level: 0.5, low: 36, high: 50, patterns: ['r-----', 'r--f--', 'r-----', 'r----a'] },
    chords: { timbre: 'harp', level: 0.55, low: 57, high: 74, pan: -0.3, room: 0.35, patterns: ['012321', '0.2.1.', '012.21', '01.2.1', '0.1232'] },
    melody: { timbre: 'flute', level: 0.75, low: 69, high: 84, pan: 0.2, room: 0.45 },
    second: { timbre: 'kalimba', level: 0.7, low: 69, high: 84, pan: 0.25, room: 0.4 },
    motifs: ['5--6--', '5-67--', '7--5-4', '5-45--', '8--7--', '5-7-6-', '7-----'],
    endings: ['5-----', '6--5--', '5-----'],
    sparkle: { timbre: 'glock', level: 0.28, low: 86, high: 98, pan: -0.5, room: 0.5 },
  },

  /** Thinking music: vibraphone, plucked strings and a little wood. */
  'logic-lab': {
    key: { tonic: A, mode: 'dorian' },
    tempo: 92,
    slots: 8,
    beat: 2,
    level: 0.55,
    space: 1,
    questions: ['i7 IV i7 ii7', 'i7 ii7 III IV', 'i7 III7 IV ii7', 'i7 v7 III IV', 'III7 ii7 i7 IV'],
    answers: ['ii7 v7 i7 i7', 'IV v7 i7 i7', 'III7 ii7 v7 i7', 'IV ii7 i7 i7', 'VII IV i7 i7'],
    bass: { timbre: 'bass', level: 0.65, low: 36, high: 50, patterns: ['r-f-o-f-', 'r---f-a-', 'r-..f-a-', 'r-t-f-a-'] },
    chords: { timbre: 'pizzicato', level: 0.5, low: 57, high: 74, pan: -0.35, room: 0.2, patterns: ['..c...c.', '0.1..2.1', '..c..c..', '.0.1.2..', '0..1..2.'] },
    pad: { timbre: 'glasspad', level: 0.25, low: 55, high: 71, room: 0.3 },
    melody: { timbre: 'vibes', level: 0.75, low: 67, high: 84, pan: 0.2, room: 0.25 },
    second: { timbre: 'marimba', level: 0.75, low: 67, high: 84, pan: 0.25, room: 0.2 },
    motifs: ['5-.7-.6-', '..5-7-6-', '7-5-..6-', '5--7--6-', '5-6-..8-', '8--7--5-'],
    endings: ['5-------', '6--5----', '..5-----'],
    sparkle: { timbre: 'celesta', level: 0.3, low: 84, high: 96, pan: 0.5, room: 0.3 },
    rhythm: [{ timbre: 'woodblock', pitch: 79, level: 0.22, pan: 0.4, room: 0.15, patterns: ['...x..x.', '..x...x.', '...x....'] }],
  },

  /** Floating slowly between the stars. */
  'code-planet': {
    key: { tonic: F, mode: 'lydian' },
    tempo: 66,
    slots: 8,
    beat: 2,
    level: 0.455,
    space: 2.6,
    questions: ['I9 II I9 iii7', 'I9 iii7 vi7 II', 'vi7 II I9 V', 'I9 V/3 vi7 II', 'iii7 II I9 II'],
    answers: ['II iii7 I9 I7', 'vi7 iii7 II I9', 'V II I9 I7', 'iii7 V II I9', 'II V I7 I9'],
    pad: { timbre: 'glasspad', level: 0.6, low: 53, high: 71, room: 0.5 },
    bass: { timbre: 'bass', level: 0.55, low: 36, high: 50, patterns: ['r-------', 'r-----f-', 'r-------'] },
    chords: { timbre: 'glass', level: 0.4, low: 60, high: 78, pan: -0.4, room: 0.4, echo: 0.4, patterns: ['0...2.1.', '..1...3.', '0..2..3.', '0.1.2...'] },
    melody: { timbre: 'flute', level: 0.55, low: 69, high: 86, pan: 0.15, room: 0.6, echo: 0.25 },
    second: { timbre: 'glass', level: 0.6, low: 72, high: 89, pan: 0.25, room: 0.5, echo: 0.4 },
    motifs: ['5---7---', '7-----6-', '9---7---', '5-7-9---', '..5---8-', '8---5---'],
    endings: ['5-------', '..5-----', '6---5---'],
    sparkle: { timbre: 'glock', level: 0.3, low: 86, high: 100, pan: 0.6, room: 0.6, echo: 0.5 },
  },

  /** Fresh air: thumb piano, wooden flute and seeds in a shaker. */
  'science-valley': {
    key: { tonic: G, mode: 'mixolydian' },
    tempo: 80,
    slots: 8,
    beat: 2,
    level: 0.54,
    space: 1.4,
    questions: ['I VII IV VII', 'I v VII IV', 'I IV VII IV', 'vi IV I VII', 'I ii7 IV VII'],
    answers: ['VII IV I I9', 'IV VII I I', 'v IV I I', 'ii7 IV I I9', 'vi VII IV I'],
    pad: { timbre: 'strings', level: 0.3, low: 53, high: 70, room: 0.35 },
    bass: { timbre: 'bass', level: 0.6, low: 36, high: 50, patterns: ['r--f--r-', 'r-----f-', 'r--r--f-', 'r---f-a-'] },
    chords: { timbre: 'kalimba', level: 0.55, low: 57, high: 74, pan: -0.3, room: 0.25, patterns: ['0.21.2.1', '0.1.21..', '01.2.1.2', '0..21.2.'] },
    melody: { timbre: 'flute', level: 0.65, low: 67, high: 83, pan: 0.2, room: 0.4 },
    second: { timbre: 'marimba', level: 0.8, low: 67, high: 83, pan: 0.2, room: 0.25 },
    motifs: ['5-6-7---', '7-6-5-4-', '5--6-7--', '8--76---', '5-7-6-5-', '..7---6-'],
    endings: ['5-------', '4-5-----', '6-5-----'],
    sparkle: { timbre: 'glock', level: 0.25, low: 84, high: 96, pan: -0.5, room: 0.45 },
    rhythm: [{ timbre: 'shaker', pitch: 72, level: 0.16, pan: 0.35, room: 0.1, patterns: ['x.x.x.x.', '..x...x.', 'x.xxx.x.'] }],
  },

  /** A ukulele and a xylophone that cannot stand still. */
  'creative-studio': {
    key: { tonic: C, mode: 'mixolydian' },
    tempo: 100,
    slots: 8,
    beat: 2,
    swing: 0.28,
    level: 0.54,
    space: 0.8,
    questions: ['I IV I VII', 'I vi IV VII', 'I v IV VII', 'I ii7 IV VII', 'IV I/3 ii7 VII'],
    answers: ['VII IV I I', 'IV VII I I6', 'ii7 IV I I', 'vi IV I I6', 'v VII IV I'],
    bass: { timbre: 'pizzicato', level: 0.7, low: 36, high: 50, patterns: ['r-..f-..', 'r-f-r-a-', 'r-..f-a-', 'r-..o-f-'] },
    chords: { timbre: 'ukulele', level: 0.5, low: 60, high: 76, pan: -0.3, room: 0.15, patterns: ['..c...c.', '..c..cc.', '0.c.1.c.', '..c...cc'] },
    melody: { timbre: 'xylophone', level: 0.7, low: 72, high: 89, pan: 0.25, room: 0.2 },
    second: { timbre: 'flute', level: 0.55, low: 69, high: 84, pan: 0.2, room: 0.25 },
    motifs: ['5-65..7-', '5-7-6---', '8-.7-.5-', '..5-67--', '7-5-6-5-', '5-5-8---'],
    endings: ['5-......', '7-6-5---', '5---....'],
    sparkle: { timbre: 'glock', level: 0.25, low: 84, high: 96, pan: 0.5, room: 0.3 },
    rhythm: [
      { timbre: 'shaker', pitch: 72, level: 0.18, pan: 0.4, room: 0.1, patterns: ['..x...x.', 'x.xxx.xx', '..xx..x.'] },
      { timbre: 'woodblock', pitch: 74, level: 0.18, pan: -0.45, room: 0.15, patterns: ['....x...', '......x.', '...x....'] },
    ],
  },

  /** On the road with a guitar and a hand drum. */
  'discovery-world': {
    key: { tonic: D, mode: 'mixolydian' },
    tempo: 94,
    slots: 8,
    beat: 2,
    level: 0.51,
    space: 1.1,
    questions: ['I VII IV I/3', 'I IV VII IV', 'I v VII IV', 'IV I/3 ii7 VII', 'I vi IV VII'],
    answers: ['VII IV I I', 'ii7 VII I I9', 'IV v I I', 'vi VII IV I', 'IV VII I I'],
    bass: { timbre: 'bass', level: 0.65, low: 36, high: 50, patterns: ['r--r--f-', 'r---f---', 'r--f--a-', 'r-----r-'] },
    chords: { timbre: 'guitar', level: 0.6, low: 55, high: 73, pan: -0.3, room: 0.2, patterns: ['0213.213', '0.1.2.1.', '021.3.1.', '0.21.213'] },
    melody: { timbre: 'marimba', level: 0.8, low: 67, high: 86, pan: 0.25, room: 0.25 },
    second: { timbre: 'flute', level: 0.6, low: 69, high: 84, pan: 0.2, room: 0.35 },
    motifs: ['5--57---', '7--65---', '5-7-9---', '8--7-6--', '5--6--7-', '..5-5-8-'],
    endings: ['5-------', '6--5----', '5---....'],
    rhythm: [
      { timbre: 'handdrum', pitch: 45, level: 0.35, pan: 0.1, room: 0.2, patterns: ['X..x..x.', 'X...x.x.', 'X..x....'] },
      { timbre: 'shaker', pitch: 72, level: 0.13, pan: 0.45, room: 0.1, patterns: ['..x...x.', 'x.x.x.x.'] },
    ],
  },

  /** A friendly street café: electric piano with a bossa nova step. */
  'life-city': {
    key: { tonic: G, mode: 'ionian' },
    tempo: 104,
    slots: 8,
    beat: 2,
    level: 0.46,
    space: 1,
    questions: ['I7 vi7 ii7 V7', 'iii7 vi7 ii7 V7', 'I7 IV7 iii7 vi7', 'I7 iii7 IV7 V7', 'IV7 iii7 vi7 ii7'],
    answers: ['ii7 V7 I7 I6', 'IV7 iii7 ii7 I7', 'ii7 V7 iii7 I6', 'IV7 V7 I6 I7', 'vi7 ii7 V7 I7'],
    bass: { timbre: 'bass', level: 0.7, low: 36, high: 50, patterns: ['r--ff--r', 'r--f--a-', 'r--rf--f', 'r---f--a'] },
    chords: { timbre: 'keys', level: 0.55, low: 57, high: 74, pan: -0.25, room: 0.2, patterns: ['c--c--c-', '..c--c--', 'c---.c--', '.c--c---'] },
    melody: { timbre: 'vibes', level: 0.7, low: 69, high: 86, pan: 0.25, room: 0.25 },
    second: { timbre: 'flute', level: 0.55, low: 69, high: 84, pan: 0.2, room: 0.3 },
    motifs: ['..5-7--6', '..6---5-', '7--6--5-', '5--67---', '.5-7-8--', '8--7-6--'],
    endings: ['5-------', '..6-5---', '.5------'],
    rhythm: [
      { timbre: 'shaker', pitch: 74, level: 0.15, pan: 0.4, room: 0.1, patterns: ['xxXxxxXx', 'x.X.x.X.', 'xxXx.xX.'] },
      { timbre: 'woodblock', pitch: 77, level: 0.16, pan: -0.45, room: 0.2, patterns: ['x..x..x.', '..x..x..', '...x..x.'] },
    ],
  },

  /** Clockwork that hums along happily. */
  'robotics-factory': {
    key: { tonic: G, mode: 'dorian' },
    tempo: 100,
    slots: 8,
    beat: 2,
    level: 0.55,
    space: 0.9,
    questions: ['i VII IV VII', 'i III VII IV', 'i IV i VII', 'i v VII IV', 'III VII i IV'],
    answers: ['VII IV i i', 'III IV i i', 'IV v i i', 'III VII IV i', 'v VII i i'],
    pad: { timbre: 'horns', level: 0.25, low: 53, high: 69, room: 0.3 },
    bass: { timbre: 'bass', level: 0.65, low: 36, high: 50, patterns: ['r-r-f-r-', 'r---r-f-', 'r-o-r-a-', 'r-..r-..'] },
    chords: { timbre: 'chip', level: 0.4, low: 57, high: 74, pan: -0.3, room: 0.15, patterns: ['0.2.1.2.', '0.20.121', '0.1.3.1.', '01.201.2'] },
    melody: { timbre: 'xylophone', level: 0.65, low: 70, high: 87, pan: 0.25, room: 0.2 },
    second: { timbre: 'keys', level: 0.65, low: 67, high: 82, pan: 0.2, room: 0.2 },
    motifs: ['5-5-7-5-', '5.7.5.4.', '7-7-6-5-', '5-..8-..', '5-6-7-..', '8-7-5---'],
    endings: ['5-......', '5-5-5---', '7-5-....'],
    sparkle: { timbre: 'glock', level: 0.25, low: 84, high: 96, pan: 0.5, room: 0.3 },
    rhythm: [
      { timbre: 'tick', pitch: 84, level: 0.2, pan: 0.4, room: 0.1, patterns: ['x.x.x.x.', 'x...x...', 'x.x.x.xx'] },
      { timbre: 'woodblock', pitch: 70, level: 0.2, pan: -0.4, room: 0.15, patterns: ['..x...x.', '..x.....', '..x..xx.'] },
    ],
  },

  /** Quiet courage: horns, a running harp and a slow drum. */
  'digital-heroes': {
    key: { tonic: A, mode: 'aeolian' },
    tempo: 88,
    slots: 8,
    beat: 2,
    level: 0.43,
    space: 1.8,
    questions: ['i VI III VII', 'i iv VI VII', 'i VII VI VII', 'VI III iv VII', 'i III VI VII'],
    answers: ['VI VII i i7', 'iv v i i', 'iv VI VII i', 'VI III VII i', 'III iv VII i'],
    pad: { timbre: 'horns', level: 0.45, low: 53, high: 70, room: 0.4 },
    bass: { timbre: 'bass', level: 0.6, low: 36, high: 50, patterns: ['r-------', 'r---f---', 'r-----r-', 'r-----a-'] },
    chords: { timbre: 'harp', level: 0.5, low: 57, high: 74, pan: -0.3, room: 0.3, patterns: ['01232321', '0.121.21', '01210121', '012.3.2.'] },
    melody: { timbre: 'flute', level: 0.65, low: 69, high: 86, pan: 0.15, room: 0.4 },
    second: { timbre: 'celesta', level: 0.7, low: 69, high: 86, pan: 0.2, room: 0.35 },
    motifs: ['5---8---', '5--67---', '8-7-6---', '5-6-8---', '5---7-6-', '9---8-7-'],
    endings: ['5-------', '6---5---', '5-----..'],
    sparkle: { timbre: 'glock', level: 0.25, low: 84, high: 96, pan: 0.5, room: 0.45 },
    rhythm: [{ timbre: 'handdrum', pitch: 41, level: 0.3, pan: 0, room: 0.35, patterns: ['X.......', 'X.....x.', 'X...x...'] }],
  },

  /** A match on the lawn: plucked strings that skip along, and a whistled tune. */
  'game-garden': {
    key: { tonic: C, mode: 'ionian' },
    tempo: 112,
    slots: 8,
    beat: 2,
    swing: 0.2,
    level: 0.5,
    space: 0.8,
    questions: ['I V/3 vi V', 'I IV I/3 V', 'I vi ii7 V', 'IV I/3 ii7 V', 'I IV vi V'],
    answers: ['IV V7 I I', 'ii7 V7 I I9', 'IV I/3 V7 I', 'vi IV V7 I', 'ii7 V7 vi I'],
    bass: { timbre: 'pizzicato', level: 0.7, low: 36, high: 50, patterns: ['r.f.r.f.', 'r.f.r.a.', 'r...f.r.', 'r.r.f.a.'] },
    chords: { timbre: 'guitar', level: 0.45, low: 57, high: 74, pan: -0.3, room: 0.15, patterns: ['..c...c.', '.0c..1c.', '..c..c.2', '0.c.1.c.'] },
    melody: { timbre: 'flute', level: 0.6, low: 69, high: 86, pan: 0.15, room: 0.25 },
    second: { timbre: 'xylophone', level: 0.65, low: 69, high: 86, pan: 0.25, room: 0.2 },
    motifs: ['5.5.7-5-', '7-6.5---', '5.6.7-8-', '8-.7.5--', '..5.6.7-', '5-7.5-4-'],
    endings: ['5---....', '7.6.5---', '5.5.5---'],
    sparkle: { timbre: 'glock', level: 0.25, low: 84, high: 96, pan: 0.5, room: 0.3 },
    rhythm: [
      { timbre: 'woodblock', pitch: 74, level: 0.18, pan: -0.45, room: 0.15, patterns: ['X...x...', 'X..x..x.', 'X...x.x.'] },
      { timbre: 'shaker', pitch: 74, level: 0.13, pan: 0.4, room: 0.1, patterns: ['..x...x.', '.xX..xX.', '..x..xX.'] },
    ],
  },

  /** Story time on the carpet: a soft guitar and a music box. */
  'my-classroom': {
    key: { tonic: F, mode: 'ionian' },
    tempo: 76,
    slots: 8,
    beat: 2,
    level: 0.61,
    space: 0.9,
    melodySteps: PENTATONIC,
    questions: ['I IV I V', 'I vi IV V', 'I V/3 vi IV', 'vi IV I/3 V', 'I iii IV V'],
    answers: ['IV I/3 V7 I', 'IV V7 I I', 'ii7 V7 I I9', 'vi IV V7 I', 'IV V7 vi I'],
    bass: { timbre: 'bass', level: 0.5, low: 36, high: 50, patterns: ['r-------', 'r---f---', 'r-----a-'] },
    chords: { timbre: 'guitar', level: 0.6, low: 55, high: 72, pan: -0.25, room: 0.2, patterns: ['0.1.2.1.', '0.12.1.2', '0..12.1.', '0.2.1.2.'] },
    melody: { timbre: 'musicbox', level: 0.7, low: 72, high: 89, pan: 0.2, room: 0.25 },
    second: { timbre: 'marimba', level: 0.75, low: 65, high: 81, pan: 0.2, room: 0.2 },
    motifs: ['5-6-5---', '7-6-5-4-', '5---7-6-', '6-5-6---', '5-5-6-7-', '8---6---'],
    endings: ['5-------', '6-5-----', '5---....'],
    sparkle: { timbre: 'celesta', level: 0.25, low: 84, high: 96, pan: 0.5, room: 0.3 },
  },

  /** For quiet work and tired moments: very few notes and a lot of air. */
  calm: {
    key: { tonic: C, mode: 'ionian' },
    tempo: 56,
    slots: 8,
    beat: 2,
    level: 0.465,
    space: 2.8,
    melodySteps: PENTATONIC,
    questions: ['I9 vi7 IV9 V6', 'I9 iii7 IV9 vi7', 'IV9 I/3 ii7 Vsus', 'vi7 IV9 I9 Vsus'],
    answers: ['IV9 iii7 ii7 I9', 'ii7 Vsus I9 I6', 'IV9 I/3 IV6 I9', 'vi7 ii7 Vsus I9'],
    pad: { timbre: 'strings', level: 0.6, low: 53, high: 71, room: 0.5 },
    bass: { timbre: 'bass', level: 0.45, low: 36, high: 50, patterns: ['r-------', 'r-------', 'r---f---'] },
    chords: { timbre: 'harp', level: 0.45, low: 57, high: 74, pan: -0.3, room: 0.45, echo: 0.2, patterns: ['0...2...', '0.1...2.', '..1...2.', '0..1....'] },
    melody: { timbre: 'keys', level: 0.6, low: 67, high: 84, pan: 0.15, room: 0.45, echo: 0.2 },
    second: { timbre: 'vibes', level: 0.6, low: 67, high: 84, pan: 0.2, room: 0.45, echo: 0.2 },
    motifs: ['5-------', '7---6---', '5-----6-', '..5---7-', '6---5---'],
    endings: ['5-------', '..5-----'],
    sparkle: { timbre: 'glock', level: 0.2, low: 84, high: 96, pan: 0.5, room: 0.6 },
  },
} satisfies Record<string, Arrangement>;

export type MusicTrack = keyof typeof ARRANGEMENTS;
/** Every piece of background music, for menus and for checking names. */
export const MUSIC_TRACKS = Object.keys(ARRANGEMENTS) as MusicTrack[];

/** Content can name a piece this version does not know. It then gets the welcome music. */
export function arrangementFor(track: string): Arrangement {
  return ARRANGEMENTS[(Object.hasOwn(ARRANGEMENTS, track) ? track : 'home') as MusicTrack];
}
