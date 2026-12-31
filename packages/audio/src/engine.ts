import { createCounter } from './counting.ts';
import { microphone } from './microphone.ts';
import { createMixer, type Mixer } from './mixer.ts';
import { createMusicPlayer, type MusicPlayer } from './music/player.ts';
import { createNoteBox } from './notes.ts';
import { changeSettings, DEFAULT_AUDIO_SETTINGS } from './settings.ts';
import { createSilentEngine } from './silent.ts';
import { createSoundbox } from './soundbox.ts';
import { toGain } from './synth/loudness.ts';
import type { AudioEngine, AudioSettings, SfxName } from './types.ts';
import { createDeviceSpeaker } from './voice/device.ts';
import { createFilePlayer, type FilePlayer } from './voice/files.ts';
import { browserSpeech, type SpeechPlatform } from './voice/platform.ts';
import { createVoice } from './voice/voice.ts';

export interface AudioEngineOptions {
  settings?: Partial<AudioSettings>;
  /** What speaks when there is no recording. The voices of the browser when missing, nobody with null. */
  speech?: SpeechPlatform | null;
}

/** These deserve a moment without competition from the music. */
const FANFARES: readonly SfxName[] = ['round', 'win', 'unlock'];
/** After these, counting starts again at the bottom of the scale. */
const NEW_COUNT: readonly SfxName[] = ['correct', 'retry', 'round', 'win', 'open'];
/** Two parts of a screen that ask for the same effect at the same time get one. */
const TOO_SOON_MS = 40;
/** No two taps are alike: a few hundredths of a semitone and a decibel of difference. */
const DETUNE_CENTS = 6;
const LOUDNESS_DB = 1;
/** Music leaves within this time when the page is hidden or everything is muted, then the device may rest. */
const QUICK_FADE = 0.3;
const REST_AFTER_MS = 700;
/** An effect that has to wait longer than this for the sound to wake up comes too late to make sense. */
const WAKE_LIMIT_MS = 500;

const jitter = (size: number) => (Math.random() * 2 - 1) * size;

/** What exists once the browser allows sound. */
interface Studio {
  context: AudioContext;
  mixer: Mixer;
  music: MusicPlayer;
  files: FilePlayer;
}

/**
 * Everything that can be heard in the app. Create one and keep it. Without Web
 * Audio, as in tests and on servers, it is silent and otherwise works the same.
 */
export function createAudioEngine(options: AudioEngineOptions = {}): AudioEngine {
  if (typeof AudioContext === 'undefined') return createSilentEngine(options.settings);

  let settings = changeSettings(DEFAULT_AUDIO_SETTINGS, options.settings ?? {});
  let track: string | null = null;
  let studio: Studio | null = null;
  let wokenAt = 0;
  let restTimer: ReturnType<typeof setTimeout> | undefined;
  let fanfareTimer: ReturnType<typeof setTimeout> | undefined;
  const lastPlayed = new Map<SfxName, number>();
  const soundbox = createSoundbox();
  const noteOf = createNoteBox();
  const counter = createCounter();
  const speech = options.speech === undefined ? browserSpeech() : options.speech;
  const device = speech && createDeviceSpeaker(speech);
  const voice = createVoice({ settings: () => settings, device, files: () => studio?.files ?? null });
  const quiet = () => settings.muted || document.hidden;

  voice.onBusy((busy) => studio?.mixer.duck('voice', busy));
  document.addEventListener('visibilitychange', refresh);
  microphone.onChange(refresh);

  /** Brings everything in line with the settings, the page and the microphone. */
  function refresh(): void {
    if (quiet() || microphone.active) voice.stop();
    if (!studio) return;
    const { context, mixer, music } = studio;
    clearTimeout(restTimer);
    mixer.apply(settings);
    mixer.duck('microphone', microphone.active);
    if (quiet()) {
      music.play(null, QUICK_FADE);
      restTimer = setTimeout(() => void context.suspend(), REST_AFTER_MS);
    } else {
      wake(context);
      music.play(settings.music > 0 ? track : null);
    }
  }

  function wake(context: AudioContext): void {
    if (context.state === 'running') return;
    wokenAt = performance.now();
    // Rejected when the browser wants to see a touch first. The next one tries again.
    context.resume().catch(() => {});
  }

  function openStudio(): void {
    const context = new AudioContext();
    const mixer = createMixer(context, settings);
    studio = { context, mixer, music: createMusicPlayer(context, mixer.music), files: createFilePlayer(context, mixer.voice) };
    soundbox.prepare();
    refresh();
  }

  function playEffect({ context, mixer }: Studio, name: SfxName, shift: number, volume: number): void {
    const buffer = soundbox.take(name, shift);
    const source = new AudioBufferSourceNode(context, { buffer, playbackRate: 2 ** (jitter(DETUNE_CENTS) / 1200) });
    source.connect(new GainNode(context, { gain: volume * toGain(jitter(LOUDNESS_DB)) })).connect(mixer.effects);
    source.start();
    if (!FANFARES.includes(name)) return;
    mixer.duck('fanfare', true);
    clearTimeout(fanfareTimer);
    fanfareTimer = setTimeout(() => mixer.duck('fanfare', false), buffer.duration * 700);
  }

  return {
    unlock() {
      speech?.unlock?.();
      if (!studio) openStudio();
      else if (!quiet()) wake(studio.context);
    },
    get settings() {
      return settings;
    },
    update(change) {
      settings = changeSettings(settings, change);
      refresh();
    },
    sfx(name, { rate, volume = 1 } = {}) {
      if (!studio || quiet() || settings.effects === 0 || microphone.active) return;
      const now = performance.now();
      if (studio.context.state !== 'running' && now - wokenAt > WAKE_LIMIT_MS) return;
      if (now - (lastPlayed.get(name) ?? -Infinity) < TOO_SOON_MS) return;
      lastPlayed.set(name, now);
      if (NEW_COUNT.includes(name)) counter.restart();
      const climb = name === 'count' && rate === undefined ? counter.next() : 0;
      const shift = rate === undefined ? climb : Math.max(-24, Math.min(24, Math.round(12 * Math.log2(rate)) || 0));
      playEffect(studio, name, shift, volume);
    },
    note(pitch, { instrument = 'keys', seconds = 0.6, volume = 1 } = {}) {
      if (!studio || quiet() || settings.effects === 0 || microphone.active) return;
      const { context, mixer } = studio;
      if (context.state !== 'running' && performance.now() - wokenAt > WAKE_LIMIT_MS) return;
      const source = new AudioBufferSourceNode(context, { buffer: noteOf(instrument, pitch, seconds) });
      source.connect(new GainNode(context, { gain: volume })).connect(mixer.effects);
      source.start();
    },
    say: (text, lang, sayOptions) => (quiet() || microphone.active ? Promise.resolve('none') : voice.say(text, lang, sayOptions)),
    playUrl: (url, playOptions) => (quiet() || microphone.active ? Promise.resolve(false) : voice.playUrl(url, playOptions)),
    stopVoice: voice.stop,
    canSpeak: (lang) => device?.canSpeak(lang) ?? false,
    onVoicesChanged: (listener) => device?.onChange(listener) ?? (() => {}),
    music(next) {
      track = next;
      refresh();
    },
    get speaking() {
      return voice.speaking;
    },
    onSpeaking: voice.onSpeaking,
  };
}
