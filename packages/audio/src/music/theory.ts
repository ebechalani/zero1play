/*
 * Scales, chords and voice leading.
 *
 * Pitches are MIDI numbers: 60 is middle C and 12 steps are an octave. A pitch
 * class is a pitch without its octave: 0 is any C, 7 is any G.
 */

export const MODES = {
  ionian: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
} as const;
export type Mode = keyof typeof MODES;

export interface Key {
  /** Pitch class of the home note. */
  tonic: number;
  mode: Mode;
}

export interface Chord {
  /** As written in the arrangement, for example `V7/3`. */
  symbol: string;
  /** Pitch classes: root, third (or fourth), fifth, and the added colour if there is one. */
  tones: number[];
  /** Pitch class of the lowest note. */
  bass: number;
}

export const pitchClass = (pitch: number) => ((pitch % 12) + 12) % 12;
export const toHz = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12);

const NUMERALS = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii'];
/** Scale steps above the root. Every chord stays inside the scale, so its quality follows from the mode. */
const COLOURS: Record<string, number[]> = { '': [0, 2, 4], sus: [0, 3, 4], '6': [0, 2, 4, 5], '7': [0, 2, 4, 6], '9': [0, 2, 4, 8] };

/** Pitch class of a scale step. Step 0 is the home note, 7 the same note an octave higher. */
export function scaleTone(key: Key, step: number): number {
  return pitchClass(key.tonic + MODES[key.mode][((step % 7) + 7) % 7]);
}

/** Reads a Roman numeral: `vi`, `IVsus`, `ii7`, `V/3` (the third in the bass). */
export function readChord(symbol: string, key: Key): Chord {
  const match = /^([iv]+)(sus|6|7|9)?(?:\/([35]))?$/i.exec(symbol);
  const root = match ? NUMERALS.indexOf(match[1].toLowerCase()) : -1;
  if (!match || root < 0) throw new Error(`Unknown chord ${symbol}`);
  const tones = COLOURS[match[2] ?? ''].map((step) => scaleTone(key, root + step));
  return { symbol, tones, bass: match[3] === '3' ? tones[1] : match[3] === '5' ? tones[2] : tones[0] };
}

/** The pitch of this class that is closest to `near`, inside the range. */
export function nearestPitch(tone: number, near: number, low: number, high: number): number {
  let best = -1;
  for (let pitch = low; pitch <= high; pitch++) {
    if (pitchClass(pitch) === tone && (best < 0 || Math.abs(pitch - near) < Math.abs(best - near))) best = pitch;
  }
  if (best < 0) throw new Error('The range is smaller than an octave');
  return best;
}

/** All pitches of these classes inside the range, from low to high. */
export function pitchesIn(tones: readonly number[], low: number, high: number): number[] {
  const out: number[] = [];
  for (let pitch = low; pitch <= high; pitch++) if (tones.includes(pitchClass(pitch))) out.push(pitch);
  return out;
}

/** A semitone, or the same an octave apart: the two intervals that hurt. */
export function rubs(a: number, b: number): boolean {
  const distance = Math.abs(a - b);
  return distance === 1 || distance === 13;
}

export interface Voicing {
  bass: number;
  /** Three upper voices from low to high. */
  voices: [number, number, number];
}

/**
 * Chooses the three upper notes of a chord so that every voice moves as little as
 * possible, the way a choir would sing it: common notes stay, the others step.
 * `around` are the notes that others play at the same time.
 */
export function leadVoices(chord: Chord, bass: number, low: number, high: number, previous: Voicing | null, around: readonly number[] = []): Voicing {
  const [root, third, fifth, colour] = chord.tones;
  // The bass plays the root, so a four-note chord can leave out one of the plain tones.
  const essential = colour === undefined ? [root, third, fifth] : [third, colour];
  const pitches = pitchesIn(chord.tones, low, high);
  const centre = (low + high) / 2;
  let best: Voicing | null = null;
  let bestCost = Infinity;
  for (let a = 0; a < pitches.length; a++)
    for (let b = a + 1; b < pitches.length; b++)
      for (let c = b + 1; c < pitches.length; c++) {
        const voices: Voicing['voices'] = [pitches[a], pitches[b], pitches[c]];
        const classes = voices.map(pitchClass);
        if (new Set(classes).size < 3 || !essential.every((tone) => classes.includes(tone))) continue;
        const candidate = { bass, voices };
        // The arpeggio also uses the notes an octave higher.
        const clashes = around.filter((other) => voices.some((pitch) => rubs(pitch, other) || rubs(pitch + 12, other))).length;
        const cost = effort(candidate, previous) + clashes * 12 + Math.abs((voices[0] + voices[1] + voices[2]) / 3 - centre) * 0.35;
        if (cost < bestCost) [best, bestCost] = [candidate, cost];
      }
  if (!best) throw new Error(`No voicing for ${chord.symbol} between ${low} and ${high}`);
  return best;
}

function effort(next: Voicing, previous: Voicing | null): number {
  const { voices } = next;
  const gaps = [voices[1] - voices[0], voices[2] - voices[1]];
  let cost = 0;
  for (const gap of gaps) cost += gap < 3 ? 2 : Math.max(0, gap - 8);
  for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) if (rubs(voices[a], voices[b])) cost += 12;
  if (!previous) return cost;
  for (let i = 0; i < 3; i++) cost += Math.abs(voices[i] - previous.voices[i]);
  return cost + parallels(previous, next) * 5;
}

/** Pairs of voices that move together in fifths or octaves, which makes them sound like one. */
export function parallels(from: Voicing, to: Voicing): number {
  const before = [from.bass, ...from.voices];
  const after = [to.bass, ...to.voices];
  let count = 0;
  for (let i = 0; i < 4; i++)
    for (let j = i + 1; j < 4; j++) {
      const interval = pitchClass(after[j] - after[i]);
      const moves = after[i] !== before[i] && after[j] !== before[j];
      const sameWay = Math.sign(after[i] - before[i]) === Math.sign(after[j] - before[j]);
      if (moves && sameWay && (interval === 0 || interval === 7) && interval === pitchClass(before[j] - before[i])) count++;
    }
  return count;
}
