import { useCallback } from 'react';
import type { LocalizedText, Profile, Reward } from '@zero1/core';
import { defineStrings } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';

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

/** Remembers that the child has unwrapped a present. What was not unwrapped waits in the room. */
export function useOpened(): (rewardId: string) => void {
  const { profiles } = useApp();
  return useCallback(
    (rewardId) => {
      const { activeId } = profiles.getState();
      if (!activeId) return;
      profiles
        .update(activeId, ({ rewards }) => ({ rewards: rewards.map((entry) => (entry.id === rewardId ? { ...entry, opened: true } : entry)) }))
        // Then it is celebrated once more in the room, which nobody minds.
        .catch((error: unknown) => console.error('It could not be saved that a present was opened.', error));
    },
    [profiles],
  );
}
