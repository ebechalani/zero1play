import { createRoom, type Stereo } from '../synth/room.ts';
import { TIMBRES } from '../synth/timbres.ts';
import { SAMPLE_RATE, type Samples } from '../synth/tone.ts';
import type { Arrangement, Part, RangedPart } from './arrangement.ts';
import type { Bar, Note } from './composer.ts';

/** Neighbouring bars overlap by this many seconds, so the seam between them cannot be heard. */
const SEAM = 0.01;
/** Samples of a tone that are mixed between two breaths. Chords last for seconds, which is too much at once for an old computer. */
const PIECE = 12_000;

export interface Renderer {
  /** Seconds from the start of one bar to the start of the next. */
  readonly barSeconds: number;
  /**
   * Turns the next bar into sound. The result is a little longer than the bar and
   * must overlap the following one. The generator pauses after every small piece
   * of work, so the caller can let the screen breathe in between.
   */
  render(bar: Bar): Generator<void, Stereo>;
}

/** Low notes sit a little to the left and high ones to the right, like at a piano. */
function seat(part: Part, pitch: number): number {
  const { low, high } = part as Partial<RangedPart>;
  const spread = low === undefined || high === undefined ? 0 : ((pitch - low) / (high - low) - 0.5) * 0.5;
  return Math.max(-1, Math.min(1, (part.pan ?? 0) + spread));
}

/** Plays the bars of one arrangement. Whatever still rings at the end of a bar is carried over into the next. */
export function createRenderer(arrangement: Arrangement, rate = SAMPLE_RATE): Renderer {
  const slot = 60 / arrangement.tempo / arrangement.beat;
  const frames = 2 * Math.round((arrangement.slots * slot * rate) / 2);
  const seam = 2 * Math.round((SEAM * rate) / 2);
  const reach = frames + Math.ceil((8 * slot + 2) * rate);
  const sound: Stereo = { left: new Float32Array(reach), right: new Float32Array(reach) };
  /** What the room hears. */
  const distant = new Float32Array(reach);
  const room = createRoom(rate, arrangement.space);
  /** Working space for one note at a time. */
  const scratch = new Float32Array(reach);
  /** Long chords return to the same few notes, always of the same length, so each one is computed only once. */
  const chordTones = new Map<number, Samples>();

  function partOf(name: Note['part']): Part {
    const part = name.startsWith('rhythm') ? arrangement.rhythm?.[Number(name.slice(6))] : arrangement[name as 'chords'];
    if (!part) throw new Error(`Nobody plays ${name}`);
    return part;
  }

  function* play(note: Note): Generator<void> {
    const part = partOf(note.part);
    const timbre = TIMBRES[part.timbre];
    const seconds = slot * (timbre.rings ? note.free : note.length);
    const sing = (force: number) => {
      const out = scratch.subarray(0, Math.ceil((seconds + timbre.release) * rate)).fill(0);
      return out.subarray(0, timbre.play(out, rate, note.pitch, seconds, force));
    };
    const steady = note.part === 'pad';
    const tone = steady ? (chordTones.get(note.pitch) ?? sing(1).slice()) : sing(note.force);
    if (steady) chordTones.set(note.pitch, tone);

    const angle = ((seat(part, note.pitch) + 1) * Math.PI) / 4;
    const level = part.level * arrangement.level * (steady ? note.force : 1);
    const [left, right] = [Math.cos(angle) * level, Math.sin(angle) * level];
    yield* place(tone, note.at, left, right, (part.room ?? 0) * level);
    if (part.echo) {
      // Twice, softer each time, and first from the other side.
      yield* place(tone, note.at + 3, right * part.echo, left * part.echo, 0);
      yield* place(tone, note.at + 6, left * part.echo ** 2, right * part.echo ** 2, 0);
    }
  }

  function* place(tone: Samples, at: number, left: number, right: number, far: number): Generator<void> {
    const start = Math.round(at * slot * rate);
    const end = Math.min(tone.length, reach - start);
    for (let from = 0; from < end; from += PIECE) {
      yield;
      for (let i = from; i < Math.min(end, from + PIECE); i++) {
        const value = tone[i];
        sound.left[start + i] += value * left;
        sound.right[start + i] += value * right;
        if (far > 0) distant[start + i] += value * far;
      }
    }
  }

  /** Cuts off the finished bar. Its last moment fades out here and fades in at the start of the next bar. */
  function cut(samples: Samples): Samples {
    const block = samples.slice(0, frames + seam);
    samples.copyWithin(0, frames).fill(0, reach - frames);
    for (let i = 0; i < seam; i++) {
      block[frames + i] *= 1 - i / seam;
      samples[i] *= i / seam;
    }
    return block;
  }

  return {
    barSeconds: frames / rate,
    *render(bar) {
      for (const note of bar.notes) yield* play(note);
      for (let from = 0; from < frames; from += 6000) {
        room(distant, sound, from, Math.min(frames, from + 6000), seam);
        yield;
      }
      distant.copyWithin(0, frames).fill(0, reach - frames);
      return { left: cut(sound.left), right: cut(sound.right) };
    },
  };
}
