import { createContext, useContext, type ReactNode } from 'react';

/** Sounds the controls ask for. All of them are effects of `@zero1/audio`. */
export type FeedbackSound = 'tap' | 'pick' | 'open' | 'close' | 'star' | 'turn';
export type PlayFeedback = (sound: FeedbackSound) => void;

const SoundFeedbackContext = createContext<PlayFeedback | null>(null);

/** Gives the toys their voice: `<SoundFeedbackProvider play={(name) => audio.sfx(name)}>`. Silent without it. */
export function SoundFeedbackProvider({ play, children }: { play: PlayFeedback | null; children: ReactNode }) {
  return <SoundFeedbackContext value={play}>{children}</SoundFeedbackContext>;
}

/** `useSoundFeedback()?.('tap')` plays a sound when the app wants one. */
export function useSoundFeedback(): PlayFeedback | null {
  return useContext(SoundFeedbackContext);
}
