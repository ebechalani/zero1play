// The voices of an Android tablet. Its web view cannot read aloud, so the app lends its own voices:
// apps/play/native/android/app/src/main/java/com/zero1education/play/DeviceVoicePlugin.java
import { registerPlugin } from '@capacitor/core';
import type { DeviceVoice, SpeechPlatform, UtteranceEvents } from '@zero1/audio';

interface DeviceVoicePlugin {
  voices(): Promise<{ voices: DeviceVoice[] }>;
  speak(options: { id: string; text: string; voice: string; rate: number; volume: number }): Promise<void>;
  stop(): Promise<void>;
  addListener(event: 'voices', listener: () => void): Promise<unknown>;
  addListener(event: 'speech', listener: (event: { id: string; what: keyof UtteranceEvents }) => void): Promise<unknown>;
}

export function androidSpeech(): SpeechPlatform {
  const tablet = registerPlugin<DeviceVoicePlugin>('DeviceVoice');
  const listeners = new Set<() => void>();
  const changed = () => listeners.forEach((listener) => listener());
  const texts = new Map<string, UtteranceEvents>();
  let voices: DeviceVoice[] = [];
  let count = 0;

  const report = (error: unknown) => console.error('The voices of the tablet do not answer.', error);
  const look = () =>
    tablet.voices().then((answer) => {
      voices = answer.voices;
      changed();
    }, report);
  // The voices need a moment to wake up. Later, a grown-up may have added one in the settings of the tablet.
  void tablet.addListener('voices', look);
  document.addEventListener('visibilitychange', () => void (document.hidden || look()));
  void tablet.addListener('speech', ({ id, what }) => {
    const events = texts.get(id);
    if (what !== 'start') texts.delete(id);
    events?.[what]();
  });
  void look();

  return {
    voices: () => voices.filter((voice) => voice.localService || navigator.onLine),
    onVoicesChanged(listener) {
      listeners.add(listener);
      addEventListener('online', listener);
      addEventListener('offline', listener);
    },
    speak({ text, voice, rate, volume }, events) {
      const id = String(++count);
      texts.set(id, events);
      tablet.speak({ id, text, voice: voice.voiceURI, rate, volume }).catch(() => {
        texts.delete(id);
        events.error();
      });
    },
    cancel() {
      texts.clear();
      tablet.stop().catch(report);
    },
  };
}
