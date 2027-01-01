import type { Rules } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { SelectField, Slider, Toggle } from '@zero1/ui';
import { useEditor } from './context.ts';
import { PresentField } from './PresentField.tsx';
import { MINUTES, S, SECONDS } from './strings.ts';

const TIMES = [30, 60, 120, 180, 300, 600];
const ATTEMPTS = [1, 2, 3, 5];

/** How a game is played, whatever it is about. */
export function RulesPanel() {
  const { activity, engine, config, change } = useEditor();
  const { t, tn, n } = useLocale();
  const { rules } = activity;
  const helps = engine.help?.(config) ?? 'answer';
  const set = (part: Partial<Rules>, kind?: string) => change((now) => ({ ...now, rules: { ...now.rules, ...part } }), kind);
  const number = (value: string) => (value === '' ? null : Number(value));
  const time = (seconds: number) => (seconds % 60 === 0 ? tn(MINUTES, seconds / 60) : tn(SECONDS, seconds));
  /** The usual values, and the one that is set, wherever it came from. */
  const withCurrent = (usual: number[], current: number | null) => [...new Set([...usual, ...(current === null ? [] : [current])])].sort((a, b) => a - b);
  return (
    <>
      <SelectField
        label={t(S.rounds)}
        value={String(rules.rounds ?? '')}
        onChange={(value) => set({ rounds: number(value) })}
        options={[{ value: '', label: t(S.roundsOfLevel) }, ...Array.from({ length: 20 }, (_, i) => ({ value: String(i + 1), label: n(i + 1) }))]}
      />
      {/* In free play nothing is ever wrong, and there is no light bulb. */}
      {helps !== 'none' && (
        <SelectField
          label={t(S.attempts)}
          help={t(helps === 'answer' ? S.attemptsHelp : S.attemptsHelpPlay)}
          value={String(rules.attemptsPerRound ?? '')}
          onChange={(value) => set({ attemptsPerRound: number(value) })}
          options={[{ value: '', label: t(S.asManyAsNeeded) }, ...withCurrent(ATTEMPTS, rules.attemptsPerRound).map((value) => ({ value: String(value), label: n(value) }))]}
        />
      )}
      <SelectField
        label={t(S.timeLimit)}
        help={t(S.timeHelp)}
        value={String(rules.timeLimitSec ?? '')}
        onChange={(value) => set({ timeLimitSec: number(value) })}
        options={[{ value: '', label: t(S.noLimit) }, ...withCurrent(TIMES, rules.timeLimitSec).map((value) => ({ value: String(value), label: time(value) }))]}
      />
      {helps !== 'none' && <Toggle row label={t(S.hintsOn)} help={t(S.hintsHelp)} checked={rules.hints} onChange={(hints) => set({ hints })} />}
      <Toggle row label={t(S.shuffle)} help={t(S.shuffleHelp)} checked={rules.shuffle} onChange={(shuffle) => set({ shuffle })} />
      <Toggle
        row
        label={t(S.stars)}
        help={t(activity.mastery ? S.starsOfChallenge : S.starsHelp)}
        checked={rules.scoring === 'stars'}
        disabled={activity.mastery && rules.scoring === 'stars'}
        onChange={(on) => set({ scoring: on ? 'stars' : 'none' })}
      />
      <PresentField help={t(S.presentHelp)} value={activity.rewardId} onChange={(rewardId) => change((now) => ({ ...now, rewardId }))} />
      <Slider
        label={t(S.success)}
        help={t(S.successHelp)}
        min={40}
        max={100}
        step={5}
        value={Math.round(rules.passAccuracy * 100)}
        onChange={(value) => set({ passAccuracy: value / 100 }, 'success')}
        format={(value) => `${n(value)} %`}
      />
    </>
  );
}
