import type { Lang } from '@zero1/core';
import { createSignal, type Signal } from '../signal.ts';
import type { AudioSettings, SayOptions, SpokenBy } from '../types.ts';
import type { DeviceSpeaker } from './device.ts';
import type { FilePlayer } from './files.ts';

export interface VoiceParts {
  settings(): AudioSettings;
  /** Null when the device cannot speak at all. */
  device: DeviceSpeaker | null;
  /** Null as long as the browser does not allow sound. */
  files(): FilePlayer | null;
}

/** Everything children should listen to: words, and the sounds of animals and things. One at a time. */
export interface Voice {
  say(text: string, lang: Lang, options?: SayOptions): Promise<SpokenBy>;
  playUrl(url: string, options?: Pick<SayOptions, 'interrupt'>): Promise<boolean>;
  stop(): void;
  readonly speaking: boolean;
  readonly onSpeaking: Signal<boolean>['on'];
  /** Something can be heard, so the music should step back. Does not flicker between two sentences. */
  readonly onBusy: Signal<boolean>['on'];
}

export function createVoice({ settings, device, files }: VoiceParts): Voice {
  const speakingChanged = createSignal<boolean>();
  const busyChanged = createSignal<boolean>();
  /** Whoever speaks and whoever waits for a turn. */
  const turns = new Set<AbortController>();
  let last: Promise<unknown> = Promise.resolve();
  let speaking = false;
  let busy = false;

  function setSpeaking(now: boolean): void {
    if (now === speaking) return;
    speaking = now;
    speakingChanged.emit(now);
  }

  function setBusy(now: boolean): void {
    if (now === busy) return;
    busy = now;
    busyChanged.emit(now);
  }

  function stop(): void {
    for (const turn of turns) turn.abort();
  }

  /** Waits for its turn, or sends everybody else away. */
  function takeTurn(interrupt: boolean, perform: (signal: AbortSignal) => Promise<void>): Promise<void> {
    if (interrupt) stop();
    const turn = new AbortController();
    turns.add(turn);
    const done = last
      .then(() => (turn.signal.aborted ? undefined : perform(turn.signal)))
      .catch((error: unknown) => console.error('A voice failed.', error))
      .finally(() => {
        turns.delete(turn);
        if (turns.size === 0) setBusy(false);
      });
    last = done;
    return done;
  }

  return {
    async say(text, lang, { recording, interrupt = true, toStrangers } = {}) {
      const { muted, voice: volume } = settings();
      if (muted || volume === 0) {
        if (interrupt) stop();
        return 'none';
      }
      let spokenBy: SpokenBy = 'none';
      await takeTurn(interrupt, async (signal) => {
        const by = (who: SpokenBy) => () => {
          spokenBy = who;
          setSpeaking(true);
          setBusy(true);
        };
        const { voice, voiceRate } = settings();
        const played = recording && (await files()?.play(recording, signal, by('recording')));
        if (!played && !signal.aborted) await device?.speak(text, lang, { rate: voiceRate, volume: voice, signal, onStart: by('device'), toStrangers });
        setSpeaking(false);
      });
      return spokenBy;
    },
    async playUrl(url, { interrupt = true } = {}) {
      const { muted, voice } = settings();
      if (muted || voice === 0) return false;
      let isHeard = false;
      await takeTurn(interrupt, async (signal) => {
        await files()?.play(url, signal, () => {
          isHeard = true;
          setBusy(true);
        });
      });
      return isHeard;
    },
    stop,
    get speaking() {
      return speaking;
    },
    onSpeaking: speakingChanged.on,
    onBusy: busyChanged.on,
  };
}
