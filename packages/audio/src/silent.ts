import { changeSettings, DEFAULT_AUDIO_SETTINGS } from './settings.ts';
import type { AudioEngine, AudioSettings } from './types.ts';

const nothing = () => {};

/** Everything works and nothing can be heard: for tests, servers and browsers without Web Audio. */
export function createSilentEngine(settings: Partial<AudioSettings> = {}): AudioEngine {
  let current = changeSettings(DEFAULT_AUDIO_SETTINGS, settings);
  return {
    unlock: nothing,
    get settings() {
      return current;
    },
    update(change) {
      current = changeSettings(current, change);
    },
    sfx: nothing,
    note: nothing,
    say: () => Promise.resolve('none'),
    playUrl: () => Promise.resolve(false),
    stopVoice: nothing,
    canSpeak: () => false,
    onVoicesChanged: () => nothing,
    music: nothing,
    speaking: false,
    onSpeaking: () => nothing,
  };
}
