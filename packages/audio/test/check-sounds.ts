// Runs inside a browser, see tools/audio-check.mjs: computes every effect and every piece
// of music the way the app does, and measures what comes out of the mixer.
import { createRng } from '@zero1/core';
import { countingShift } from '../src/counting.ts';
import { drawEffect, versionsOf, wantedLoudness } from '../src/effects.ts';
import { createMixer } from '../src/mixer.ts';
import { arrangementFor, MUSIC_TRACKS } from '../src/music/arrangement.ts';
import { createComposer, type Bar } from '../src/music/composer.ts';
import { createRenderer } from '../src/music/render.ts';
import { DEFAULT_AUDIO_SETTINGS } from '../src/settings.ts';
import { toBuffer } from '../src/soundbox.ts';
import { averageLoudness, impactLoudness, peak } from '../src/synth/loudness.ts';
import { findClicks, levels, silences, type Click } from '../src/synth/measure.ts';
import type { Stereo } from '../src/synth/room.ts';
import { SAMPLE_RATE, type Samples } from '../src/synth/tone.ts';
import { SFX_NAMES } from '../src/types.ts';
import { finish } from '../src/work.ts';

/** What the speakers of most devices use. */
const DEVICE_RATE = 48_000;
const sides = ({ left, right }: Stereo) => [left, right] as const;
const clicksIn = (channels: readonly Samples[], rate: number): Click[] => channels.flatMap((samples) => findClicks(samples, rate));

export interface EffectReport {
  name: string;
  seconds: number;
  /** Seconds until it is as loud as it gets, minus 20 dB. More than a blink feels slow. */
  answersAfter: number;
  loudness: number;
  wanted: number;
  peak: number;
  clicks: Click[];
  /** Level of the last hundredth of a second, in decibels. */
  end: number;
  gaps: number;
  /** Milliseconds of work. */
  work: number;
}

export function checkEffects(): EffectReport[] {
  const items = [
    ...SFX_NAMES.flatMap((name) => Array.from({ length: versionsOf(name) }, (_, version) => ({ name, version, shift: 0 }))),
    ...Array.from({ length: 21 }, (_, i) => ({ name: 'count' as const, version: 0, shift: countingShift(i + 1) })),
  ];
  return items.map(({ name, version, shift }) => {
    const start = performance.now();
    const sound = finish(drawEffect(name, version, shift));
    const work = performance.now() - start;
    const channels = sides(sound);
    const curve = levels(channels, SAMPLE_RATE, 0.002);
    const loudest = Math.max(...curve);
    return {
      name: `${name}${versionsOf(name) > 1 ? ` ${version + 1}` : ''}${shift ? ` +${shift}` : ''}`,
      seconds: sound.left.length / SAMPLE_RATE,
      answersAfter: curve.findIndex((level) => level > loudest - 20) * 0.002,
      loudness: impactLoudness(channels, SAMPLE_RATE),
      wanted: wantedLoudness(name),
      peak: peak(channels),
      clicks: clicksIn(channels, SAMPLE_RATE),
      end: levels(channels, SAMPLE_RATE).at(-1)!,
      gaps: silences(channels, SAMPLE_RATE, 0.1).filter(({ to }) => to < sound.left.length / SAMPLE_RATE - 0.02).length,
      work,
    };
  });
}

export interface MusicReport {
  track: string;
  bars: number;
  seconds: number;
  loudness: number;
  /** The quietest and the loudest bar. */
  softest: number;
  loudest: number;
  peak: number;
  clicks: Click[];
  /** The longest silence in seconds. */
  longestGap: number;
  /** Difference to a performance without seams, in decibels below the music. */
  seam: number;
  /** Bars that have been heard before, note for note, and how many of them follow directly. */
  repeated: number;
  twins: number;
  /** Milliseconds of work for a bar, and for nearly every piece of it between two breaths. */
  work: number;
  step: number;
}

export const trackNames = () => MUSIC_TRACKS;

const nameNotes = ({ notes }: Bar) => notes.map(({ part, at, pitch }) => `${part}:${Math.round(at * 4)}:${pitch}`).sort().join(' ');

export async function checkMusic(track: string, bars: number, seed: number): Promise<MusicReport> {
  const arrangement = arrangementFor(track);
  const composer = createComposer(arrangement, createRng(seed));
  const renderer = createRenderer(arrangement);
  const step = Math.round(renderer.barSeconds * SAMPLE_RATE);
  const length = step * bars + SAMPLE_RATE;
  const whole: Stereo = { left: new Float32Array(length), right: new Float32Array(length) };
  const parts: Stereo[] = [];
  const written: string[] = [];
  let work = 0;
  const steps: number[] = [];

  for (let i = 0; i < bars; i++) {
    const start = performance.now();
    const bar = composer.next();
    const job = renderer.render(bar);
    let before = start;
    let result = job.next();
    for (; !result.done; result = job.next()) {
      const now = performance.now();
      steps.push(now - before);
      before = now;
    }
    work += performance.now() - start;
    written.push(nameNotes(bar));
    parts.push(result.value);
    for (const side of ['left', 'right'] as const) result.value[side].forEach((value, k) => (whole[side][i * step + k] += value));
  }

  // Once as the player does it, one buffer after the other, and once in one piece.
  const played = await perform(length, (context, output) =>
    parts.forEach((part, i) => {
      const source = new AudioBufferSourceNode(context, { buffer: toBuffer(part) });
      source.connect(output);
      source.start(i * renderer.barSeconds);
    }),
  );
  const ideal = await perform(length, (context, output) => {
    const source = new AudioBufferSourceNode(context, { buffer: toBuffer(whole) });
    source.connect(output);
    source.start();
  });
  const difference = played.map((samples, side) => samples.map((value, i) => value - ideal[side][i]));

  const music = sides(whole).map((samples) => samples.subarray(0, step * bars));
  const each = parts.map((part) => averageLoudness(sides(part), SAMPLE_RATE));
  return {
    track,
    bars,
    seconds: renderer.barSeconds,
    loudness: averageLoudness(music, SAMPLE_RATE),
    softest: Math.min(...each),
    loudest: Math.max(...each),
    peak: peak(played),
    // At the rate it was computed: raising the rate adds corners between the samples that look like tiny clicks.
    clicks: clicksIn(sides(whole), SAMPLE_RATE),
    longestGap: Math.max(0, ...silences(music, SAMPLE_RATE, 0.05).map(({ from, to }) => to - from)),
    seam: Math.max(...levels(difference, DEVICE_RATE)) - Math.max(...levels(ideal, DEVICE_RATE)),
    repeated: written.length - new Set(written).size,
    twins: written.filter((bar, i) => bar === written[i - 1]).length,
    work: work / bars,
    // The few longest ones only tell how busy the computer was with other things.
    step: steps.sort((a, b) => a - b)[Math.floor(steps.length * 0.95)],
  };
}

/** Lets the real mixer play something, with all sliders up. */
async function perform(length: number, play: (context: OfflineAudioContext, music: AudioNode) => void): Promise<Samples[]> {
  const context = new OfflineAudioContext(2, Math.ceil((length / SAMPLE_RATE) * DEVICE_RATE), DEVICE_RATE);
  const mixer = createMixer(context, { ...DEFAULT_AUDIO_SETTINGS, music: 1 });
  play(context, mixer.music);
  const buffer = await context.startRendering();
  return [buffer.getChannelData(0), buffer.getChannelData(1)];
}

/** The worst that can happen: a fanfare, stars, touches and loud music at the same moment, all sliders up. */
export async function checkCrowd(): Promise<{ peak: number; clicks: Click[] }> {
  const context = new OfflineAudioContext(2, 5 * DEVICE_RATE, DEVICE_RATE);
  const mixer = createMixer(context, { ...DEFAULT_AUDIO_SETTINGS, effects: 1, music: 1, voice: 1 });
  const play = (sound: Stereo, output: AudioNode, at: number) => {
    const source = new AudioBufferSourceNode(context, { buffer: toBuffer(sound) });
    source.connect(output);
    source.start(at);
  };
  const arrangement = arrangementFor('discovery-world');
  const composer = createComposer(arrangement, createRng(3));
  const renderer = createRenderer(arrangement);
  play(finish(renderer.render(composer.next())), mixer.music, 0);
  for (const name of ['win', 'unlock', 'round', 'correct', 'star', 'star', 'tap', 'tap', 'drop'] as const) play(finish(drawEffect(name)), mixer.effects, 0.2);
  const buffer = await context.startRendering();
  const channels = [buffer.getChannelData(0), buffer.getChannelData(1)];
  return { peak: peak(channels), clicks: clicksIn(channels, DEVICE_RATE) };
}
