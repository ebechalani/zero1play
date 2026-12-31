import type { Lang } from '@zero1/core';
import type { TimbreName } from './synth/timbres.ts';

/** Everything that can play a melody or a rhythm. */
export type Instrument = TimbreName;

export interface NoteOptions {
  /** Default `keys`, a soft piano. */
  instrument?: Instrument;
  /** How long the key is held. Default 0.6. */
  seconds?: number;
  /** 0 to 1. Default 1. */
  volume?: number;
}

/** Every sound effect in the app. All of them are synthesised, so there is nothing to download or license. */
export const SFX_NAMES = [
  'tap',
  'pick',
  'drop',
  'flip',
  'correct',
  'retry',
  'round',
  'win',
  'star',
  'whoosh',
  'step',
  'turn',
  'bump',
  'collect',
  'unlock',
  'hint',
  'open',
  'close',
  'count',
] as const;
export type SfxName = (typeof SFX_NAMES)[number];

export interface AudioSettings {
  muted: boolean;
  /** 0 to 1. */
  effects: number;
  music: number;
  voice: number;
  /** Speaking rate, 0.6 (slow) to 1.2. */
  voiceRate: number;
}

/** How a text was spoken: a recording, the device voice, or not at all. */
export type SpokenBy = 'recording' | 'device' | 'none';

export interface SayOptions {
  /** URL of a recorded voice. Preferred over the device voice. */
  recording?: string | null;
  /** Stop whatever is being said first. Default true. */
  interrupt?: boolean;
  /**
   * For a text that tells something about a child, such as a nickname. Only a voice on this device
   * may read it. A voice from the internet is a stranger, and says these words instead.
   */
  toStrangers?: string;
}

export interface AudioEngine {
  /** Browsers only allow sound after a touch. Call from the first pointer or key event. */
  unlock(): void;
  readonly settings: AudioSettings;
  update(settings: Partial<AudioSettings>): void;
  sfx(name: SfxName, options?: { rate?: number; volume?: number }): void;
  /** Plays one note at once. `pitch` counts in semitones as pianos do: 60 is middle C, 72 the C above it. */
  note(pitch: number, options?: NoteOptions): void;
  /** Resolves when speaking ends or is interrupted. Never rejects. */
  say(text: string, lang: Lang, options?: SayOptions): Promise<SpokenBy>;
  /**
   * Plays a sound file, such as an animal or an engine. Resolves when it is over, and to
   * false when nothing could be heard. `interrupt` works as in `say`.
   */
  playUrl(url: string, options?: Pick<SayOptions, 'interrupt'>): Promise<boolean>;
  stopVoice(): void;
  /** Can this device speak the language without a recording? */
  canSpeak(lang: Lang): boolean;
  /** Notifies when the list of device voices changes; they often load late. */
  onVoicesChanged(listener: () => void): () => void;
  /** Starts a gentle generated loop, or fades to silence with null. */
  music(track: string | null): void;
  /** True while a voice is speaking. */
  readonly speaking: boolean;
  onSpeaking(listener: (speaking: boolean) => void): () => void;
}
