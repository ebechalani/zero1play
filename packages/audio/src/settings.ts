import type { AudioSettings } from './types.ts';

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = { muted: false, effects: 0.8, music: 0.35, voice: 1, voiceRate: 0.9 };

const LIMITS = { effects: [0, 1], music: [0, 1], voice: [0, 1], voiceRate: [0.6, 1.2] } as const;

/** Takes over every valid value. Volumes stay inside their limits, whatever a slider delivers. */
export function changeSettings(before: AudioSettings, change: Partial<AudioSettings>): AudioSettings {
  const after = { ...before, muted: change.muted ?? before.muted };
  for (const name of ['effects', 'music', 'voice', 'voiceRate'] as const) {
    const value = change[name];
    if (typeof value === 'number' && !Number.isNaN(value)) after[name] = Math.min(LIMITS[name][1], Math.max(LIMITS[name][0], value));
  }
  return after;
}
