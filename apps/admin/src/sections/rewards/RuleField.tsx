import { useRef } from 'react';
import { Icon, type IconName } from '@zero1/art';
import type { LocalizedText, Reward, RewardRule } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { NumberField, RadioCards, SelectField } from '@zero1/ui';
import { gameName } from '../activities/strings.ts';
import { isOnMap } from '../worlds/games.ts';
import { isGiven, mostOf, troubleOf } from './reach.ts';
import { newRule, type RuleKind } from './rules.ts';
import { COUNTS, RULES, S } from './strings.ts';
import { explain, useGoals } from './useGoals.ts';

const ICONS: Record<RuleKind, IconName> = {
  stars: 'star',
  activities: 'activities',
  worlds: 'worlds',
  mastery: 'finish',
  improvement: 'arrow-up',
  perseverance: 'heart',
  surprises: 'search',
  mission: 'lesson',
  welcome: 'gift',
};
/** Nobody plays more than this. */
const MOST = 999;

/** What a child has to do for a reward: the kind of goal, how much of it, and where. */
export function RuleField({ reward, onChange }: { reward: Reward; onChange(rule: RewardRule): void }) {
  const locale = useLocale();
  const { t, n } = locale;
  const { content, places, sentence } = useGoals();
  /** Going back to a kind of goal, its number is still there. */
  const before = useRef(new Map<RuleKind, RewardRule>());
  const { rule } = reward;
  const { missions, worlds, activities } = content;
  const ready = activities.filter(({ status }) => status === 'published');
  const stories = missions.filter(({ status }) => status === 'published');
  const most = mostOf(rule, content);
  const trouble = troubleOf(rule, content);
  const change = (next: RewardRule) => {
    before.current.set(next.kind, next);
    onChange(next);
  };

  // Only what children find in the app. What is chosen already stays in the list, whatever has become of it.
  const worldsFor = (kind: 'activities' | 'mastery') =>
    worlds
      .filter((world) => isOnMap(world) && ready.some(({ data }) => data.worldId === world.id && (kind === 'activities' || data.mastery)))
      .sort((a, b) => a.data.order - b.data.order)
      .map(({ id, data }) => ({ value: id, label: t(data.name) || id }));
  const games = [...new Set(ready.map(({ data }) => data.engine.id))].map((id) => ({ value: id, label: t(gameName(id)) })).sort((a, b) => a.label.localeCompare(b.label));
  const withChosen = (options: { value: string; label: string }[], chosen: string | null | undefined, name: LocalizedText | undefined, gone: string) =>
    chosen && !options.some(({ value }) => value === chosen) ? [...options, { value: chosen, label: t(name) || gone }] : options;
  const worldName = (id?: string | null) => worlds.find((world) => world.id === id)?.data.name;

  return (
    <>
      <RadioCards
        label={t(S.goal)}
        hideLabel
        columns={3}
        className="reward-rules"
        value={rule.kind}
        onChange={(kind) => {
          before.current.set(rule.kind, rule);
          change(before.current.get(kind) ?? newRule(kind, stories[0]?.id ?? ''));
        }}
        options={(Object.keys(RULES) as RuleKind[]).map((kind) => ({ value: kind, label: t(RULES[kind]), picture: <Icon name={ICONS[kind]} />, disabled: kind === 'mission' && stories.length === 0 && rule.kind !== kind }))}
      />
      {rule.kind !== 'welcome' && (
        <div className="reward-rule">
          {rule.kind === 'mission' && (
            <SelectField
              label={t(S.whichStory)}
              value={rule.missionId}
              onChange={(missionId) => change({ ...rule, missionId })}
              options={withChosen(stories.map(({ id, data }) => ({ value: id, label: t(data.title) || id })), rule.missionId, missions.find(({ id }) => id === rule.missionId)?.data.title, t(S.goneStory))}
            />
          )}
          {rule.kind === 'mastery' && (
            <SelectField
              label={t(S.whichWorld)}
              value={rule.worldId ?? ''}
              onChange={(worldId) => change({ kind: 'mastery', count: 1, worldId: worldId || null })}
              options={[{ value: '', label: t(S.anyWorld) }, ...withChosen(worldsFor('mastery'), rule.worldId, worldName(rule.worldId), t(S.goneWorld))]}
            />
          )}
          {'count' in rule && !(rule.kind === 'mastery' && rule.worldId) && (
            <NumberField
              label={t(rule.kind === 'improvement' || rule.kind === 'perseverance' ? S.howOften : S.howMany)}
              value={rule.count}
              min={1}
              max={MOST}
              onChange={(count) => change({ ...rule, count })}
              help={most !== null && t(S.upTo, { n: n(most) })}
            />
          )}
          {rule.kind === 'activities' && (
            <>
              <SelectField
                label={t(S.whichWorld)}
                value={rule.worldId ?? ''}
                onChange={(worldId) => change({ ...rule, worldId: worldId || null })}
                options={[{ value: '', label: t(S.anyWorld) }, ...withChosen(worldsFor('activities'), rule.worldId, worldName(rule.worldId), t(S.goneWorld))]}
              />
              <SelectField
                label={t(S.whichGame)}
                value={rule.engineId ?? ''}
                onChange={(engineId) => change({ ...rule, engineId: engineId || null })}
                options={[{ value: '', label: t(S.anyGame) }, ...withChosen(games, rule.engineId, gameName(rule.engineId ?? ''), '')]}
              />
            </>
          )}
        </div>
      )}
      <div className="reward-goal">
        <Icon name="gift" />
        <div>
          <strong>{sentence(rule)}</strong>
          <p>{t(COUNTS[rule.kind])}</p>
        </div>
      </div>
      {trouble && (
        <p className="reward-note" data-serious={trouble.why !== 'onlyPacks' || undefined} role="status">
          <Icon name={trouble.why === 'onlyPacks' ? 'info' : 'warning'} />
          {explain(trouble, rule, locale, places)}
        </p>
      )}
      {isGiven(reward.id, content) && (
        <p className="reward-note">
          <Icon name="info" />
          {t(S.alsoGiven)}
        </p>
      )}
    </>
  );
}
