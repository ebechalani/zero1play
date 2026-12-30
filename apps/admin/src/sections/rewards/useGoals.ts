import { useMemo } from 'react';
import { LANG_INFO, LANGS, type Reward, type RewardRule } from '@zero1/core';
import { useLocale, type Locale } from '@zero1/i18n';
import { useItems } from '../../app/context.tsx';
import { isGiven, troubleOf, type Content, type Trouble } from './reach.ts';
import { sentenceOf, type Places } from './rules.ts';
import { S } from './strings.ts';

/** Says of every goal what a child has to do for it, and what stands in the way. */
export function useGoals() {
  const locale = useLocale();
  const activities = useItems('activity');
  const worlds = useItems('world');
  const missions = useItems('mission');
  return useMemo(() => {
    const content: Content = { activities, worlds, missions };
    const places: Places = { worlds: worlds.map(({ data }) => data), stories: missions.map(({ data }) => data) };
    return {
      content,
      places,
      sentence: (rule: RewardRule) => sentenceOf(rule, locale, places),
      /** Nothing is wrong with a goal that nobody can reach when a game or a story hands the reward over. */
      warning: ({ id, rule }: Pick<Reward, 'id' | 'rule'>): string | null => {
        const trouble = troubleOf(rule, content);
        return trouble && trouble.why !== 'onlyPacks' && !isGiven(id, content) ? explain(trouble, rule, locale, places) : null;
      },
    };
  }, [locale, activities, worlds, missions]);
}

export function explain(trouble: Trouble, rule: RewardRule, { t, n, lang }: Locale, { worlds }: Places): string {
  if (trouble.why === 'notOnMap') return t(S.notOnMap, { world: t(worlds.find(({ id }) => 'worldId' in rule && id === rule.worldId)?.name) });
  if (!('most' in trouble)) return t(S[trouble.why]);
  const isEverywhere = trouble.langs.length === LANGS.length;
  const languages = new Intl.ListFormat(lang).format(trouble.langs.map((one) => LANG_INFO[one].nativeName));
  return t(trouble.why === 'onlyPacks' ? S.onlyPacks : isEverywhere ? S.tooMany : S.tooManyIn, { n: n(trouble.most), languages });
}
