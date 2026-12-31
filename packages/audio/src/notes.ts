import { render } from './effects.ts';
import { toBuffer } from './soundbox.ts';
import type { Stereo } from './synth/room.ts';
import { TIMBRES } from './synth/timbres.ts';
import { SAMPLE_RATE } from './synth/tone.ts';
import type { Instrument } from './types.ts';
import { finish } from './work.ts';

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

/** Computes a note when it is played for the first time, which takes a few milliseconds, and keeps it. */
export function createNoteBox() {
  const ready = new Map<string, AudioBuffer>();
  return (instrument: Instrument, pitch: number, seconds: number): AudioBuffer => {
    const tone = Math.round(Math.max(LOWEST, Math.min(HIGHEST, pitch)));
    const length = Math.max(0.05, Math.min(4, seconds));
    const key = `${instrument}/${tone}/${length}`;
    const buffer = ready.get(key) ?? toBuffer(finish(drawNote(instrument, tone, length)));
    // The note that was not played for the longest time makes room.
    ready.delete(key);
    ready.set(key, buffer);
    if (ready.size > MOST) ready.delete(ready.keys().next().value!);
    return buffer;
  };
}
