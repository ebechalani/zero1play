import { render } from './effects.ts';
import { toBuffer } from './soundbox.ts';
import type { Stereo } from './synth/room.ts';
import { TIMBRES } from './synth/timbres.ts';
import { SAMPLE_RATE } from './synth/tone.ts';
import type { Instrument } from './types.ts';
import { finish, inBackground, type Task } from './work.ts';

/** A note is a little quieter than an effect, because many of them sound together. */
const LOUDNESS_LUFS = -18;
const ROOM = 0.12;
/** The deepest and the highest note that a small loudspeaker can play. */
const LOWEST = 36;
const HIGHEST = 96;
/** Notes that are kept. A piano of four octaves needs fewer. */
const MOST = 120;

/** One note, `seconds` long, before the instrument rings on. */
export function drawNote(instrument: Instrument, pitch: number, seconds: number, rate = SAMPLE_RATE): Generator<void, Stereo> {
  const { play, release } = TIMBRES[instrument];
  return render([{ at: 0, seconds: seconds + release, pan: 0, fill: (out) => play(out, rate, pitch, seconds, 0.8) }], ROOM, LOUDNESS_LUFS, rate);
}

/** So far up and down from a played note the others are prepared: whoever plays C soon wants an E. */
const REACH = 12;
const NEIGHBOURS = Array.from({ length: REACH }, (_, i) => [i + 1, -i - 1]).flat();

/**
 * Computes a note when it is played for the first time, which takes a few milliseconds, and keeps it.
 * Afterwards it prepares the notes around it in the background, so that the next one of a melody
 * comes without any delay, also on a slow tablet.
 */
export function createNoteBox() {
  const ready = new Map<string, AudioBuffer>();
  /** Pitches that are prepared next, the nearest first. The latest played note decides. */
  let wishes: { instrument: Instrument; tone: number; length: number }[] = [];
  let running: { key: string; task: Task } | null = null;

  const keyOf = (instrument: Instrument, tone: number, length: number) => `${instrument}/${tone}/${length}`;
  const keep = (key: string, buffer: AudioBuffer) => {
    // The note that was not played for the longest time makes room.
    ready.delete(key);
    ready.set(key, buffer);
    if (ready.size > MOST) ready.delete(ready.keys().next().value!);
    return buffer;
  };
  function prepareNext(): void {
    if (running) return;
    const wish = wishes.shift();
    if (!wish) return;
    const key = keyOf(wish.instrument, wish.tone, wish.length);
    if (ready.has(key)) return prepareNext();
    const task = inBackground(drawNote(wish.instrument, wish.tone, wish.length), (sound) => {
      running = null;
      keep(key, toBuffer(sound));
      prepareNext();
    });
    running = { key, task };
  }

  return (instrument: Instrument, pitch: number, seconds: number): AudioBuffer => {
    const tone = Math.round(Math.max(LOWEST, Math.min(HIGHEST, pitch)));
    const length = Math.max(0.05, Math.min(4, seconds));
    const key = keyOf(instrument, tone, length);
    // It is in work already, so only the rest of it has to be done.
    if (running?.key === key) running.task.hurry();
    const buffer = keep(key, ready.get(key) ?? toBuffer(finish(drawNote(instrument, tone, length))));
    wishes = NEIGHBOURS.map((step) => ({ instrument, tone: tone + step, length })).filter(({ tone }) => tone >= LOWEST && tone <= HIGHEST);
    prepareNext();
    return buffer;
  };
}
