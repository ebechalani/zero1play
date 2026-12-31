// What the friend beside the stage says during a round, and the sounds of things that are shared.
import type { LocalizedText } from '@zero1/core';
import type { StageApi } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Wish } from './tasks.ts';
import { BY, S } from './strings.ts';

/** The white keys of a piano, upwards from middle C. Equal plates sound equal. */
const SCALE = [0, 2, 4, 5, 7, 9, 11];
const pitchOf = (count: number) => 60 + 12 * Math.floor((count - 1) / 7) + SCALE[(count - 1) % 7];

export function useVoice(api: StageApi) {
  const { spoken, t, n, lang } = useLocale();
  return {
    say(text: LocalizedText, values: Record<string, number> = {}) {
      api.announce(t(text, Object.fromEntries(Object.entries(values).map(([key, value]) => [key, n(value)]))));
      return api.say(spoken(text, values));
    },
    /** Arabic says how many more with a word of its own. */
    sayWish: ({ kind, amount }: Wish) =>
      void api.say(spoken({ more: S.wishMore, twice: S.wishTwice, fewer: S.wishFewer }[kind], { n: lang === 'ar' ? BY[amount] : amount })),
    /** The more things lie on a plate, the higher it sounds. */
    ring: (count: number, isAdded = true) => api.note(pitchOf(Math.max(1, count)), { instrument: 'marimba', seconds: 0.4, volume: isAdded ? 0.75 : 0.35 }),
    /** Into the jar. */
    knock: () => api.note(79, { instrument: 'xylophone', seconds: 0.4, volume: 0.5 }),
    /** Everybody is happy. */
    cheer: () => [60, 64, 67, 72].forEach((pitch) => api.note(pitch, { instrument: 'harp', seconds: 0.9, volume: 0.5 })),
  };
}
