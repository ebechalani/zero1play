import type { AudioSettings } from './types.ts';

/** Moves a control smoothly, so nothing ever clicks. It starts after `delay` and arrives about `seconds` later. */
export function glide(context: BaseAudioContext, param: AudioParam, value: number, seconds: number, delay = 0): void {
  param.cancelScheduledValues(context.currentTime);
  param.setTargetAtTime(value, context.currentTime + delay, seconds / 4);
}

/** Ears judge loudness by ratios. With this curve the middle of a slider also sounds like the middle. */
const toVolume = (slider: number) => slider ** 1.25;

/** Reasons for the music to step back, and how much of it is left. */
const DUCKING = { voice: 0.3, fanfare: 0.3, microphone: 0 } as const;
export type DuckReason = keyof typeof DUCKING;

export interface Mixer {
  /** Connect sounds to one of these. */
  readonly effects: AudioNode;
  readonly music: AudioNode;
  readonly voice: AudioNode;
  apply(settings: AudioSettings): void;
  /** Turns the music down while something more important can be heard. */
  duck(reason: DuckReason, on: boolean): void;
}

/** The loudest sum of sounds that is still shaped properly. */
const HEADROOM = 4;
/** Leaves normal levels untouched and rounds off the peaks, should many sounds meet. */
function softLimit(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(4097);
  const knee = 0.7;
  const room = 0.98 - knee;
  for (let i = 0; i < curve.length; i++) {
    const x = (i / 2048 - 1) * HEADROOM;
    const size = Math.abs(x);
    curve[i] = Math.sign(x) * (size < knee ? size : knee + room * Math.tanh((size - knee) / room));
  }
  return curve;
}

/** Three sliders, one limiter and nothing else: the graph every sound goes through. */
export function createMixer(context: BaseAudioContext, settings: AudioSettings): Mixer {
  const limiter = new WaveShaperNode(context, { curve: softLimit() });
  const sum = new GainNode(context, { gain: 1 / HEADROOM });
  sum.connect(limiter).connect(context.destination);
  // A slider through which nothing plays stands still, and would only move when the next
  // sound begins. Silence keeps all of them moving.
  const silence = new ConstantSourceNode(context, { offset: 0 });
  silence.start();

  const slider = (gain: number, output: AudioNode) => {
    const node = new GainNode(context, { gain });
    silence.connect(node).connect(output);
    return node;
  };
  const sliders = {
    effects: slider(toVolume(settings.effects), sum),
    music: slider(toVolume(settings.music), sum),
    voice: slider(toVolume(settings.voice), sum),
  };
  const stage = slider(1, sliders.music);
  const reasons = new Set<DuckReason>();

  return {
    effects: sliders.effects,
    voice: sliders.voice,
    music: stage,
    apply(next) {
      for (const name of ['effects', 'music', 'voice'] as const) glide(context, sliders[name].gain, toVolume(next[name]), 0.12);
    },
    duck(reason, on) {
      if (on === reasons.has(reason)) return;
      if (on) reasons.add(reason);
      else reasons.delete(reason);
      const level = Math.min(1, ...[...reasons].map((active) => DUCKING[active]));
      // Step back quickly. Return without hurry, and not at all between two sentences.
      if (on) glide(context, stage.gain, level, 0.3);
      else glide(context, stage.gain, level, 1.5, 0.5);
    },
  };
}
