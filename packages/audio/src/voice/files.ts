import { glide } from '../mixer.ts';
import { wait } from '../signal.ts';
import { averageLoudness, peak, toGain } from '../synth/loudness.ts';
import type { Samples } from '../synth/tone.ts';

/** A file that takes longer to arrive is not worth waiting for. The device voice is faster. */
const LOAD_LIMIT_MS = 6000;
const CACHE_SECONDS = 60;
/** Every file is brought to this loudness, but a very quiet one is not blown up into noise. */
const LOUDNESS = -18;
const MOST_GAIN = 15;

/** A sound file, ready to play: without the silence around it and as loud as all others. */
interface Clip {
  buffer: AudioBuffer;
  from: number;
  seconds: number;
  gain: number;
}

/** Finds the part of a recording in which something can be heard, in seconds. */
export function findSound(channels: readonly Samples[], rate: number): { from: number; seconds: number } {
  const step = Math.round(rate / 100);
  const levels: number[] = [];
  for (let start = 0; start < channels[0].length; start += step) {
    const end = Math.min(channels[0].length, start + step);
    let energy = 0;
    for (const samples of channels) for (let i = start; i < end; i++) energy += samples[i] ** 2;
    levels.push(Math.sqrt(energy / step / channels.length));
  }
  // Soft consonants are up to a hundred times weaker than a vowel, so stay a little generous.
  const audible = Math.max(0.0008, Math.max(...levels) / 100);
  const first = levels.findIndex((level) => level > audible);
  if (first < 0) return { from: 0, seconds: channels[0].length / rate };
  const from = Math.max(0, first * step - 0.06 * rate) / rate;
  const to = Math.min(channels[0].length, (levels.findLastIndex((level) => level > audible) + 1) * step + 0.15 * rate) / rate;
  return { from, seconds: to - from };
}

function toClip(buffer: AudioBuffer): Clip {
  const channels = Array.from({ length: Math.min(2, buffer.numberOfChannels) }, (_, i) => buffer.getChannelData(i));
  // The first seconds are enough to know how loud a file is.
  const sample = channels.map((channel) => channel.subarray(0, 20 * buffer.sampleRate));
  const wanted = LOUDNESS - averageLoudness(sample, buffer.sampleRate);
  const gain = Number.isFinite(wanted) ? Math.min(toGain(Math.min(MOST_GAIN, wanted)), 1 / peak(sample)) : 1;
  return { buffer, ...findSound(channels, buffer.sampleRate), gain };
}

export interface FilePlayer {
  /** False when the file cannot be played. Never rejects, and ends early when the signal is aborted. */
  play(url: string, signal: AbortSignal, onStart: () => void): Promise<boolean>;
}

export function createFilePlayer(context: BaseAudioContext, output: AudioNode): FilePlayer {
  const clips = new Map<string, Clip>();

  /** Keeps the most recent clips, up to a minute of sound. The newest one stays in any case: it is about to be played. */
  function remember(url: string, clip: Clip): void {
    clips.delete(url);
    clips.set(url, clip);
    let seconds = 0;
    for (const [key, { buffer }] of [...clips].reverse()) {
      seconds += buffer.duration;
      if (seconds > CACHE_SECONDS && key !== url) clips.delete(key);
    }
  }

  async function load(url: string): Promise<void> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    remember(url, toClip(await context.decodeAudioData(await response.arrayBuffer())));
  }

  return {
    async play(url, signal, onStart) {
      if (!clips.has(url)) {
        await wait(LOAD_LIMIT_MS, signal, (happened) => {
          load(url)
            .catch((error: unknown) => console.warn('A sound could not be loaded.', error))
            .finally(happened);
          return () => {};
        });
      }
      const clip = clips.get(url);
      if (!clip || signal.aborted) return false;
      remember(url, clip);

      const volume = new GainNode(context, { gain: 0 });
      const source = new AudioBufferSourceNode(context, { buffer: clip.buffer });
      source.connect(volume).connect(output);
      // Just long enough for a file that begins in the middle of a swing, and too short to blunt the stroke of a drum.
      glide(context, volume.gain, clip.gain, 0.006);
      source.start(0, clip.from, clip.seconds);
      onStart();
      // Waits for the end, but not forever: a device that falls asleep never reports it.
      await wait(clip.seconds * 1000 + 1500, signal, (happened) => {
        source.onended = happened;
        return () => (source.onended = null);
      });
      if (signal.aborted) {
        glide(context, volume.gain, 0, 0.08);
        source.stop(context.currentTime + 0.12);
      }
      return true;
    },
  };
}
