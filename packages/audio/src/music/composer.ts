import type { Rng } from '@zero1/core';
import type { Arrangement, MelodyPart } from './arrangement.ts';
import { leadVoices, nearestPitch, pitchClass, pitchesIn, readChord, rubs, scaleTone, type Chord, type Voicing } from './theory.ts';

export type PartName = 'pad' | 'bass' | 'chords' | 'melody' | 'second' | 'sparkle' | `rhythm${number}`;

export interface Note {
  part: PartName;
  /** Start and length in slots (eighth notes) from the beginning of the bar. */
  at: number;
  length: number;
  /** Slots until the player needs the same string or bar again. Bells and strings ring on that long. */
  free: number;
  pitch: number;
  /** How firmly it is played, 0 to 1. */
  force: number;
}

type Draft = Omit<Note, 'free'>;

export interface Bar {
  chord: Chord;
  scene: Scene;
  notes: Note[];
}
type DraftBar = Omit<Bar, 'notes'> & { notes: Draft[] };

/**
 * What happens during eight bars. `opening` lets the melody wait for four bars,
 * `second` gives it to another instrument and `air` leaves it out, so there is
 * always room to breathe.
 */
export type Scene = 'opening' | 'theme' | 'second' | 'air';

const PERIOD = 8;
/** Which bar develops which motif. `A` and `B` are motifs, `a` is a varied A, `=` is a long final note, a dot is a rest. */
const PLANS = ['ABA=aBb=', 'AaB=AaB=', 'A.B=a.B=', 'AAb=aBA=', 'ABa=B.a=', 'AbA=BBa='];
/** Where the melody is heading in each bar, in scale steps above its middle. */
const ARCH = [0, 1, 2, 0, 1, 3, 1, -1];

interface Onset {
  at: number;
  length: number;
  symbol: string;
}

/**
 * Reads a pattern with one character per slot (or two per slot): `-` holds the
 * note before it, a dot is silence, and everything else starts a note.
 */
export function readPattern(text: string, slots: number): Onset[] {
  const size = slots / text.length;
  const out: Onset[] = [];
  [...text].forEach((symbol, i) => {
    if (symbol === '-') out[out.length - 1].length += size;
    else if (symbol !== '.') out.push({ at: i * size, length: size, symbol });
  });
  return out;
}

export interface Composer {
  /** Writes the next bar. There is always a next bar, and it is never the same as the one before. */
  next(): Bar;
}

/** Composes endless music for one arrangement. The same random numbers give the same music. */
export function createComposer(arrangement: Arrangement, rng: Rng): Composer {
  const { key, slots, beat } = arrangement;
  /** Slots where the ear expects harmony: the first and, in even bars, the middle one. */
  const strong = slots === 6 && beat === 2 ? [0] : [0, slots / 2];
  const queue: Bar[] = [];
  const memory = new Map<readonly unknown[], unknown[]>();
  const scenes: Scene[] = [];
  let padVoicing: Voicing | null = null;
  let chordVoicing: Voicing | null = null;
  let bassPitch = 43;
  const melodyAt = new Map<PartName, number>();

  /** A random item that was not used recently, so nothing comes back too soon. */
  function fresh<T>(items: readonly T[]): T {
    const used = (memory.get(items) ?? []) as T[];
    const free = items.filter((item) => !used.includes(item));
    const item = rng.pick(free.length > 0 ? free : items);
    memory.set(items, [item, ...used].slice(0, Math.floor(items.length / 2)));
    return item;
  }

  function nextScene(): Scene {
    if (scenes.length === 0) return 'opening';
    const [last, before] = scenes;
    if (last !== 'air' && before !== undefined && before !== 'air') return 'air';
    return arrangement.second && last !== 'second' && rng.next() < 0.5 ? 'second' : 'theme';
  }

  function writePeriod(): Bar[] {
    const scene = nextScene();
    scenes.unshift(scene);
    const symbols = `${fresh(arrangement.questions)} ${fresh(arrangement.answers)}`.split(' ');
    const bars = symbols.map((symbol): DraftBar => ({ chord: readChord(symbol, key), scene, notes: [] }));
    writeHarmony(bars);
    writeRhythm(bars);
    if (scene === 'second') writeMelody(bars, 'second', arrangement.second!);
    else if (scene !== 'air') writeMelody(bars, 'melody', arrangement.melody);
    writeSparkle(bars);
    return bars.map((bar) => ({ ...bar, notes: bar.notes.map((note) => perform(note, bar.notes)) }));
  }

  /** From the written to the played note: off-beats swing if the style asks for it, and nobody plays like a machine. */
  function perform(note: Draft, all: Draft[]): Note {
    const line = note.part !== 'chords' && note.part !== 'sparkle';
    const following = all.find((other) => other.part === note.part && other.at > note.at + 0.3 && (line || other.pitch === note.pitch));
    const swing = arrangement.swing && Math.floor(note.at) % 2 === 1 ? arrangement.swing : 0;
    return {
      ...note,
      free: following ? following.at - note.at : slots - note.at + 0.5,
      at: Math.max(0, note.at + swing + (rng.next() - 0.5) * 0.03),
      force: Math.min(1, note.force * (0.93 + rng.next() * 0.14)),
    };
  }

  function writeHarmony(bars: DraftBar[]): void {
    const { bass, chords, pad } = arrangement;
    const bassPatterns = [fresh(bass.patterns), fresh(bass.patterns)];
    const [main, other] = [fresh(chords.patterns), fresh(chords.patterns)];
    const figures = [main, other, ...chords.patterns.filter((pattern) => pattern !== main && pattern !== other)];
    bars.forEach(({ chord, scene, notes }, i) => {
      const bassNote = nearestPitch(chord.bass, bassPitch, bass.low, bass.high);
      const following = bars[i + 1]?.chord;
      if (scene === 'air') notes.push({ part: 'bass', at: 0, length: slots, pitch: bassNote, force: 0.85 });
      else
        for (const { at, length, symbol } of readPattern(bassPatterns[i % 4 === 3 ? 1 : 0], slots)) {
          const pitch = bassLine(symbol, chord, bassNote, following);
          notes.push({ part: 'bass', at, length, pitch, force: at === 0 ? 0.85 : 0.68 });
        }
      bassPitch = bassNote;

      if (pad) {
        padVoicing = leadVoices(chord, bassNote, pad.low, pad.high, padVoicing);
        for (const pitch of padVoicing.voices) notes.push({ part: 'pad', at: 0, length: slots, pitch, force: scene === 'air' ? 0.85 : 0.7 });
      }

      chordVoicing = leadVoices(chord, bassNote, chords.low, chords.high, chordVoicing, pad ? padVoicing?.voices : []);
      const { voices } = chordVoicing;
      const ladder = [...voices, ...voices.map((pitch) => pitch + 12)];
      // Under a melody the accompaniment keeps to its figure. Alone it wanders through all of them.
      const alone = scene === 'air' || (scene === 'opening' && i < PERIOD / 2);
      const onsets = readPattern(alone ? figures[i % figures.length] : i % 4 === 3 ? other : main, slots);
      // A note is missing here and there, which is charming. Two in a row, or one of only a few, would be a hole.
      const thin = onsets.length < 4 ? 0 : scene === 'air' ? 0.28 : 0.1;
      let skipped = false;
      for (const { at, length, symbol } of onsets) {
        const accent = at === 0 ? 0.85 : strong.includes(at) ? 0.76 : 0.64;
        skipped = !skipped && at > 0 && rng.next() < thin;
        if (skipped) continue;
        if (symbol === 'c') voices.forEach((pitch, k) => notes.push({ part: 'chords', at: at + k * 0.05, length, pitch, force: accent - 0.05 * (2 - k) }));
        else notes.push({ part: 'chords', at, length, pitch: ladder[Number(symbol)], force: accent });
      }
    });
  }

  /** `r` root, `f` fifth, `o` octave, `t` third, `a` a step towards the next chord. */
  function bassLine(symbol: string, chord: Chord, root: number, following: Chord | undefined): number {
    const { low, high } = arrangement.bass;
    if (symbol === 'o') return root + 12 <= high ? root + 12 : root;
    if (symbol === 't') return nearestPitch(chord.tones[1], root + 3, low, high);
    if (symbol === 'a' && following) {
      const goal = nearestPitch(following.bass, root, low, high);
      if (goal !== root) {
        const steps = pitchesIn(scaleTones(), goal - 3, goal + 3).filter((pitch) => (root > goal ? pitch > goal : pitch < goal));
        return root > goal ? steps[0] : steps[steps.length - 1];
      }
    }
    return symbol === 'r' ? root : nearestPitch(chord.tones[2], root, low, high);
  }

  function scaleTones(): number[] {
    return [0, 1, 2, 3, 4, 5, 6].map((step) => scaleTone(key, step));
  }

  function writeRhythm(bars: DraftBar[]): void {
    arrangement.rhythm?.forEach((part, index) => {
      const phrases = [fresh(part.patterns), fresh(part.patterns)];
      bars.forEach(({ scene, notes }, i) => {
        if (scene === 'air' && i < 4) return;
        for (const { at, length, symbol } of readPattern(phrases[Math.floor(i / 4)], slots)) {
          if (symbol === 'x' && rng.next() < 0.12) continue;
          notes.push({ part: `rhythm${index}`, at, length, pitch: part.pitch, force: symbol === 'X' ? 0.8 : 0.55 });
        }
      });
    });
  }

  /** Now and then a high note glitters above everything else. */
  function writeSparkle(bars: DraftBar[]): void {
    const part = arrangement.sparkle;
    if (!part) return;
    let last = -1;
    for (const { chord, scene, notes } of bars) {
      if (rng.next() > (scene === 'air' ? 0.75 : 0.25)) continue;
      const pitches = pitchesIn(chord.tones, part.low, part.high).filter((pitch) => pitch !== last && !notes.some((other) => rubs(pitch, other.pitch)));
      if (pitches.length === 0) continue;
      const at = rng.pick(scene === 'air' ? [1, 2, 3, slots / 2 + 1] : [slots - 3, slots - 2]);
      last = rng.pick(pitches);
      notes.push({ part: 'sparkle', at, length: slots - at, pitch: last, force: 0.6 });
      const above = pitches.filter((pitch) => pitch > last && pitch - last <= 9);
      if (above.length > 0 && rng.next() < 0.5) notes.push({ part: 'sparkle', at: at + 1, length: slots - at - 1, pitch: above[0], force: 0.45 });
    }
  }

  function writeMelody(bars: DraftBar[], name: PartName, part: MelodyPart): void {
    const ladder = pitchesIn((arrangement.melodySteps ?? [0, 1, 2, 3, 4, 5, 6]).map((step) => scaleTone(key, step)), part.low, part.high);
    const middle = Math.floor(ladder.length / 2);
    const motifs = { A: fresh(arrangement.motifs), B: fresh(arrangement.motifs) };
    const plan = fresh(PLANS);
    const waits = bars[0].scene === 'opening' ? PERIOD / 2 : 0;
    let position = melodyAt.get(name) ?? middle;

    bars.forEach((bar, i) => {
      const role = plan[i];
      if (i < waits || role === '.') return;
      const cadence = role === '=';
      const motif = cadence ? fresh(arrangement.endings) : motifs[role.toUpperCase() as 'A' | 'B'];
      let onsets = readPattern(motif, slots);
      if (role === 'a' || role === 'b') onsets = vary(onsets);
      const pitches = realise(onsets, bar.chord, i === PERIOD - 1);
      onsets.forEach(({ at, length }, k) => {
        const force = 0.7 + (strong.includes(at) ? 0.08 : 0) + (i % 4 === 2 ? 0.06 : 0) - (cadence ? 0.06 : 0);
        bar.notes.push({ part: name, at, length, pitch: ladder[pitches[k]], force });
      });

      /** Turns the outline of a motif into real notes above this chord. */
      function realise(line: Onset[], chord: Chord, home: boolean): number[] {
        const steps = line.map(({ symbol }) => Number(symbol) - 5);
        const wish = middle + ARCH[i] + rng.int(-1, 1);
        const base = Math.min(position + 3, Math.max(position - 3, wish));
        const out: number[] = [];
        // The notes the ear holds on to belong to the harmony …
        line.forEach(({ at, length }, k) => {
          const last = home && k === line.length - 1;
          if (!strong.includes(at) && length <= beat && !last) return;
          const previous = lastBefore(out, k) ?? position;
          out[k] = consonant(base + steps[k], previous, chord, k === 0 || steps[k] !== steps[k - 1], last);
        });
        // … and the short ones between them walk from one to the next.
        line.forEach((_, k) => {
          if (out[k] !== undefined) return;
          const previous = lastBefore(out, k) ?? position;
          const following = out.find((index, n) => n > k && index !== undefined);
          out[k] = passing(base + steps[k], previous, following, chord);
        });
        position = out[out.length - 1];
        return out;
      }
    });
    melodyAt.set(name, position);

    function lastBefore(line: number[], k: number): number | undefined {
      for (let n = k - 1; n >= 0; n--) if (line[n] !== undefined) return line[n];
      return undefined;
    }

    /** 0 for a chord note, 1 for a gentle colour, null for a note that rubs against the chord. */
    function tension(index: number, chord: Chord): 0 | 1 | null {
      const tone = pitchClass(ladder[index]);
      // This includes the root on top of its own major seventh, although it is a chord note.
      if (chord.tones.some((other) => pitchClass(tone - other) === 1)) return null;
      if (chord.tones.includes(tone)) return 0;
      return chord.tones.some((other) => pitchClass(other - tone) === 1) ? null : 1;
    }

    function consonant(wish: number, previous: number, chord: Chord, moves: boolean, home: boolean): number {
      let best = previous;
      let bestCost = Infinity;
      ladder.forEach((pitch, index) => {
        const rub = tension(index, chord);
        if (rub === null || (home && rub > 0)) return;
        const leap = Math.abs(pitch - ladder[previous]);
        let cost = Math.abs(index - wish) + rub * 1.2 + Math.max(0, leap - 7);
        if (moves && index === previous) cost += 1.5;
        if (home) cost += [0, 0.4, 0.8][chord.tones.indexOf(pitchClass(pitch))] ?? 2;
        if (cost < bestCost) [best, bestCost] = [index, cost];
      });
      return best;
    }

    /** A short note may lie outside the chord when it is reached and left by step. */
    function passing(wish: number, previous: number, following: number | undefined, chord: Chord): number {
      const index = Math.max(0, Math.min(ladder.length - 1, wish));
      const near = (other: number | undefined) => other === undefined || Math.abs(index - other) <= 1;
      if (near(previous) && near(following)) return index;
      if (following !== undefined && Math.abs(following - previous) === 2) return (following + previous) / 2;
      return consonant(index, previous, chord, true, false);
    }

    /** Small changes, so a motif is recognised but never repeated note for note. */
    function vary(onsets: Onset[]): Onset[] {
      const line = onsets.map((onset) => ({ ...onset }));
      const longest = line.reduce((a, b) => (b.length > a.length ? b : a));
      const choice = rng.next();
      if (choice < 0.4 && longest.length >= 3) {
        const half = Math.ceil(longest.length / 2);
        const step = Number(longest.symbol) + (rng.next() < 0.5 ? 1 : -1);
        line.push({ at: longest.at + half, length: longest.length - half, symbol: String(step) });
        longest.length = half;
        return line.sort((a, b) => a.at - b.at);
      }
      // Turned upside down, or with another last note.
      if (choice < 0.7) return line.map((onset) => ({ ...onset, symbol: String(10 - Number(onset.symbol)) }));
      line[line.length - 1].symbol = String(Number(line[line.length - 1].symbol) + rng.pick([-2, -1, 1, 2]));
      return line;
    }
  }

  return {
    next() {
      if (queue.length === 0) queue.push(...writePeriod());
      return queue.shift()!;
    },
  };
}
