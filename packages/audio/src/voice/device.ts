import type { Lang } from '@zero1/core';
import { createSignal, wait } from '../signal.ts';
import type { SpeechPlatform, Utterance } from './platform.ts';
import { chooseVoice } from './select.ts';
import { estimateSeconds, splitText } from './text.ts';

/** Chrome falls silent in the middle of texts that take longer than about 15 seconds. */
export const LONGEST_PART_SECONDS = 9;
/** Voices often load late. A text waits this long for them, and the list is watched for longer. */
const PATIENCE_MS = 1500;
const WATCH_EVERY_MS = 250;
const WATCH_TIMES = 24;
/** Some browsers swallow a text that follows too closely after a cancelled one. */
const PAUSE_AFTER_CANCEL_MS = 60;
/** A voice that has not begun by now is not going to. */
const START_LIMIT_MS = 5000;
/** How many voices may fail before a text is given up. */
const ATTEMPTS = 3;

/** The end of an utterance is not always reported. After this time it must be over. */
export const timeLimitMs = (text: string, lang: Lang, rate: number) => 3000 + estimateSeconds(text, lang, rate) * 2200;

export interface SpeakOptions {
  rate: number;
  volume: number;
  signal: AbortSignal;
  /** What voices from the internet say instead. Without it they may read the text as well. */
  toStrangers?: string;
  /** The first sound can be heard. */
  onStart(): void;
}

/** Speaks with the voices of the device. */
export interface DeviceSpeaker {
  canSpeak(lang: Lang): boolean;
  /** The answer of `canSpeak` may have changed. */
  onChange(listener: () => void): () => void;
  /** True when something was said, even if it was interrupted. Never rejects and always comes to an end. */
  speak(text: string, lang: Lang, options: SpeakOptions): Promise<boolean>;
}

export function createDeviceSpeaker(platform: SpeechPlatform): DeviceSpeaker {
  const changed = createSignal();
  const available = () => platform.voices().length > 0;
  let cancelledAt = -Infinity;
  platform.onVoicesChanged(changed.emit);

  // Safari does not announce its voices, so somebody has to keep looking for a while.
  let watching = !available();
  if (watching) {
    let looks = 0;
    const timer = setInterval(() => {
      if (!available() && ++looks < WATCH_TIMES) return;
      clearInterval(timer);
      watching = false;
      changed.emit();
    }, WATCH_EVERY_MS);
  }

  function cancel(): void {
    cancelledAt = performance.now();
    platform.cancel();
  }

  /** Says one part. False when this voice cannot do it. */
  function utter(utterance: Utterance, limit: number, { signal, onStart }: SpeakOptions): Promise<boolean> {
    return new Promise((resolve) => {
      let started = false;
      let over = false;
      const finish = (said: boolean) => {
        if (over) return;
        over = true;
        clearTimeout(timer);
        signal.removeEventListener('abort', giveUp);
        resolve(said);
      };
      const giveUp = () => {
        cancel();
        finish(started);
      };
      const start = () => {
        if (over || started) return;
        started = true;
        clearTimeout(timer);
        timer = setTimeout(giveUp, limit);
        onStart();
      };
      let timer = setTimeout(giveUp, START_LIMIT_MS);
      signal.addEventListener('abort', giveUp);
      try {
        platform.speak(utterance, {
          start,
          end() {
            start();
            finish(true);
          },
          error: () => finish(started),
        });
      } catch {
        finish(false);
      }
    });
  }

  return {
    canSpeak: (lang) => chooseVoice(platform.voices(), lang) !== null,
    onChange: changed.on,
    async speak(text, lang, options) {
      const { rate, volume, signal, toStrangers } = options;
      if (watching && !available()) await wait(PATIENCE_MS, signal, changed.on);
      const onDevice = () => (platform.mixesStrangers ? [] : platform.voices().filter((voice) => voice.localService));
      // Decided once for the whole text: when a voice of this device fails halfway, no stranger takes over.
      const isPrivate = toStrangers !== undefined && chooseVoice(onDevice(), lang) !== null;
      const words = isPrivate ? text : (toStrangers ?? text);
      const parts = splitText(words, (part) => estimateSeconds(part, lang, rate) <= LONGEST_PART_SECONDS);
      const failed = new Set<string>();
      let said = false;
      for (let i = 0; i < parts.length && failed.size < ATTEMPTS; ) {
        const pause = cancelledAt + PAUSE_AFTER_CANCEL_MS - performance.now();
        if (pause > 0) await wait(pause, signal);
        const voice = signal.aborted ? null : chooseVoice(isPrivate ? onDevice() : platform.voices(), lang, failed);
        if (!voice) break;
        if (await utter({ text: parts[i], voice, rate, volume }, timeLimitMs(parts[i], lang, rate), options)) {
          said = true;
          i++;
        } else {
          // The next best voice tries the same part again.
          failed.add(voice.voiceURI);
        }
      }
      return said;
    },
  };
}
