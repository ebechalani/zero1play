import { createRng, newSeed, type Rng } from '@zero1/core';
import { glide } from '../mixer.ts';
import { toBuffer } from '../soundbox.ts';
import type { Stereo } from '../synth/room.ts';
import { inBackground, type Task } from '../work.ts';
import { arrangementFor } from './arrangement.ts';
import { createComposer } from './composer.ts';
import { createRenderer } from './render.ts';

/** Seconds to come in and to leave. Both together make the cross-fade. */
const FADE_IN = 2.5;
const FADE_OUT = 1.8;
/** The next bar is ready at least this many seconds before it starts. */
const AHEAD = 0.08;

/** A piece of music without end, one bar at a time. */
export interface Stream {
  readonly barSeconds: number;
  /** Composes and computes the next bar. It overlaps the following one a little. */
  next(): Generator<void, Stereo>;
}

export function createStream(track: string, rng: Rng): Stream {
  const arrangement = arrangementFor(track);
  const composer = createComposer(arrangement, rng);
  const renderer = createRenderer(arrangement);
  return { barSeconds: renderer.barSeconds, next: () => renderer.render(composer.next()) };
}

export interface MusicPlayer {
  /** Fades over to another piece, or to silence. Asking for the current piece changes nothing. */
  play(track: string | null, fadeOut?: number): void;
}

interface Performance {
  track: string;
  stop(fade: number): void;
}

/**
 * Plays endless music. While one bar can be heard the next one is composed and
 * computed in the background, so the audio thread only plays finished buffers
 * and one timer per bar is enough.
 */
export function createMusicPlayer(context: BaseAudioContext, output: AudioNode): MusicPlayer {
  let current: Performance | null = null;

  function perform(track: string): Performance {
    const stream = createStream(track, createRng(newSeed()));
    const volume = new GainNode(context, { gain: 0 });
    volume.connect(output);
    glide(context, volume.gain, 1, FADE_IN);
    const playing = new Set<AudioBufferSourceNode>();
    let start = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let task: Task | undefined;

    function prepareBar(): void {
      task = inBackground(stream.next(), (sound) => {
        const source = new AudioBufferSourceNode(context, { buffer: toBuffer(sound) });
        source.connect(volume);
        source.onended = () => playing.delete(source);
        playing.add(source);
        // If the device was busy for too long the music waits; it never rushes to catch up.
        start = Math.max(start, context.currentTime + AHEAD);
        source.start(start);
        timer = setTimeout(prepareBar, (start - context.currentTime) * 1000 + 100);
        start += stream.barSeconds;
      });
    }
    prepareBar();

    return {
      track,
      stop(fade) {
        clearTimeout(timer);
        task?.cancel();
        glide(context, volume.gain, 0, fade);
        const end = fade * 1.5;
        for (const source of playing) source.stop(context.currentTime + end);
        setTimeout(() => volume.disconnect(), end * 1000 + 200);
      },
    };
  }

  return {
    play(track, fadeOut = FADE_OUT) {
      if (track === (current?.track ?? null)) return;
      current?.stop(fadeOut);
      current = track === null ? null : perform(track);
    },
  };
}
