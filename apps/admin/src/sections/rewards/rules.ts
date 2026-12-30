// The goal of a reward in one plain sentence, and what a new goal begins with.
import type { LocalizedText, RewardRule } from '@zero1/core';
import type { Locale } from '@zero1/i18n';
import { gameName } from '../activities/strings.ts';
import { GOALS, S } from './strings.ts';

export type RuleKind = RewardRule['kind'];

/** Everything that a rule only knows by its id. */
export interface Places {
  worlds: readonly { id: string; name: LocalizedText }[];
  stories: readonly { id: string; title: LocalizedText }[];
}

/** What a child has to do: "Finish 3 different games in Number Kingdom". What is gone is left out. */
export function sentenceOf(rule: RewardRule, { t, tn }: Pick<Locale, 't' | 'tn'>, { worlds, stories }: Places): string {
  const world = 'worldId' in rule ? t(worlds.find(({ id }) => id === rule.worldId)?.name) : '';
  switch (rule.kind) {
    case 'welcome':
      return t(S.welcome);
    case 'mission': {
      const title = t(stories.find(({ id }) => id === rule.missionId)?.title);
      return title ? t(S.mission, { title }) : t(S.anyStory);
    }
    case 'mastery':
      return world ? t(S.challengeOf, { world }) : tn(GOALS.mastery, rule.count);
    case 'activities': {
      const games = tn(GOALS.activities, rule.count);
      const what = rule.engineId ? t(S.ofKind, { what: games, kind: t(gameName(rule.engineId)) }) : games;
      return world ? t(S.inWorld, { what, world }) : what;
    }
    default:
      return tn(GOALS[rule.kind], rule.count);
  }
}

/** The usual number for each kind of goal. A first present should come soon. */
const FIRST = { stars: 10, activities: 5, worlds: 3, mastery: 3, improvement: 3, perseverance: 3, surprises: 5 };

/** Another kind of goal, with a number that suits it. `storyId` is for goals about a story. */
export function newRule(kind: RuleKind, storyId: string): RewardRule {
  if (kind === 'welcome') return { kind };
  return kind === 'mission' ? { kind, missionId: storyId } : { kind, count: FIRST[kind] };
}
