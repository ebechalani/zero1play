import type { LocalizedText, Profile, Reward } from '@zero1/core';
import { defineStrings } from '@zero1/i18n';

const K = defineStrings('app.gift', {
  text: {
    en: 'A present for you, because you went all the way to the end.',
    fr: 'Un cadeau pour toi : tu as tenu jusqu’au bout.',
    ar: 'هَدِيَّةٌ جَمِيلَةٌ، لِأَنَّنَا وَصَلْنَا إِلَى النِّهَايَة.',
  },
});

/**
 * What a child hears about a reward. Its description says how it is usually earned. When it was
 * the present of a single game or story, that would not be true.
 */
export function rewardText(reward: Reward, player: Profile | null): LocalizedText {
  return player?.rewards.find(({ id }) => id === reward.id)?.gift ? K.text : reward.description;
}
