import { useCallback, useMemo } from 'react';
import { newRewards, rewardProgress, type Reward } from '@zero1/core';
import { pluralForm, useLocale, type Locale } from '@zero1/i18n';
import { useActiveProfile, usePlayLang, useProgress } from '@zero1/runtime';
import { useLibraryContent } from '../../../parts/activities.ts';
import { howToEarn, isPossible, type HowToEarn } from './how-to-earn.ts';

/** A present, and how far the child is on the way to it. */
export interface RewardState {
  reward: Reward;
  earned: boolean;
  have: number;
  need: number;
}

/** Everything a child has earned or can still earn, in the order of the catalogue. */
export function useRewards(): RewardState[] {
  const facts = useRewardFacts();
  const lang = usePlayLang();
  return useMemo(() => {
    if (!facts) return [];
    const owned = new Set(facts.profile.rewards.map(({ id }) => id));
    const games = facts.activities.filter(({ languages }) => languages.includes(lang));
    return facts.catalog.rewards
      .filter((reward) => owned.has(reward.id) || (reward.enabled && isPossible(reward, facts.places, games)))
      .sort((a, b) => a.order - b.order)
      .map((reward) => ({ reward, ...rewardProgress(reward, facts) }));
  }, [facts, lang]);
}

/** Earned, but nobody has handed them over yet: the welcome presents of somebody who has not played. */
export function useUnclaimed(): Reward[] {
  const facts = useRewardFacts();
  return useMemo(() => (facts ? newRewards(facts) : []), [facts]);
}

function useRewardFacts() {
  const library = useLibraryContent();
  const { revision } = library;
  const player = useActiveProfile();
  const attempts = useProgress((state) => state.attempts);
  const missionsDone = useProgress((state) => state.missionsDone);
  const { id, rewards, surprises } = player ?? {};
  return useMemo(
    () =>
      id && rewards && surprises
        ? { profile: { id, rewards, surprises }, attempts, missionsDone, catalog: library.catalog, activities: library.activities(), places: { worlds: library.catalog.worlds, missions: library.missions() } }
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the revision stands for the content
    [library, revision, id, rewards, surprises, attempts, missionsDone],
  );
}

/** Says what to do for a present, and where: to read, and with all vowel marks for the voice. `from` is the screen a story comes back to. */
export function useHowToEarn(from: string): (state: RewardState) => HowToEarn & { spoken: string } {
  const library = useLibraryContent();
  const { t, tn, n, lang, spoken } = useLocale();
  return useCallback(
    ({ reward, have, need }) => {
      const places = { worlds: library.catalog.worlds, missions: library.missions() };
      const missing = Math.max(1, need - have);
      const aloud: Locale['tn'] = (phrase, count, values) => spoken(pluralForm(phrase, count, lang), { count: n(count), ...values });
      return { ...howToEarn(reward, missing, { t, tn }, places, from), spoken: howToEarn(reward, missing, { t: spoken, tn: aloud }, places, from).text };
    },
    [library, t, tn, n, lang, spoken, from],
  );
}
