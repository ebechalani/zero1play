/** A voice that is installed on the device or offered by the browser. */
export interface DeviceVoice {
  name: string;
  /** Language tag. Not always tidy: `en-GB`, `en_GB` and `eng-GBR` all exist. */
  lang: string;
  voiceURI: string;
  /** Works without a network. */
  localService: boolean;
  /** The one that is chosen in the settings of the device. */
  default: boolean;
}

export interface Utterance {
  text: string;
  voice: DeviceVoice;
  /** 1 is normal. */
  rate: number;
  /** 0 to 1. */
  volume: number;
}

/** Any of these can come late, twice or never. */
export interface UtteranceEvents {
  start(): void;
  end(): void;
  error(): void;
}

/**
 * What a device needs to offer to speak. Browsers do so by themselves. The web
 * view of Android apps does not, there the app can hand over the system's voices.
 */
export interface SpeechPlatform {
  /** The voices that can be used right now. */
  voices(): readonly DeviceVoice[];
  /** True where a voice that asks the internet looks like all the others. Then none of them learns anything about a child. */
  mixesStrangers?: boolean;
  onVoicesChanged(listener: () => void): void;
  speak(utterance: Utterance, events: UtteranceEvents): void;
  /** Stops the current text and forgets the waiting ones. */
  cancel(): void;
  /** Called with every touch, for devices that only speak after one. */
  unlock?(): void;
}

/** Chrome on Android calls every voice local, whatever the tablet does to speak with it. On large tablets it calls itself a Linux computer. */
const isAndroid = () => /Android/i.test(navigator.userAgent) || (/Linux/i.test(navigator.userAgent) && navigator.maxTouchPoints > 0);

export function browserSpeech(): SpeechPlatform | null {
  if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return null;
  const synth = speechSynthesis;
  /** Chrome forgets utterances that nobody holds on to, and then never reports their end. */
  const held = new Set<SpeechSynthesisUtterance>();
  // On iPads and iPhones the first text has to follow a touch. A silent one opens the door for all others.
  let locked = 'GestureEvent' in globalThis;
  // A text from before the page was reloaded can still be going on.
  synth.cancel();

  return {
    voices: () => synth.getVoices().filter((voice) => voice.localService || navigator.onLine),
    mixesStrangers: isAndroid(),
    onVoicesChanged(listener) {
      // Missing in older versions of Safari.
      synth.addEventListener?.('voiceschanged', listener);
      addEventListener('online', listener);
      addEventListener('offline', listener);
    },
    speak({ text, voice, rate, volume }, { start, end, error }) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice as SpeechSynthesisVoice;
      // Android looks at the language only.
      utterance.lang = voice.lang.replaceAll('_', '-');
      utterance.rate = rate;
      utterance.volume = volume;
      utterance.onstart = start;
      utterance.onend = () => {
        held.delete(utterance);
        end();
      };
      utterance.onerror = () => {
        held.delete(utterance);
        error();
      };
      held.add(utterance);
      synth.speak(utterance);
      // Some browsers pause by themselves and stay silent until somebody says otherwise.
      synth.resume();
    },
    cancel() {
      held.clear();
      synth.cancel();
    },
    unlock() {
      if (!locked || navigator.userActivation?.isActive === false) return;
      locked = false;
      const silence = new SpeechSynthesisUtterance(' ');
      silence.volume = 0;
      synth.speak(silence);
    },
  };
}
