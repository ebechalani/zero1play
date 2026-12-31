// The parcel is in balance, and now it gets the label that tells its weight.
import { useState } from 'react';
import { FitPieces, useChoices, WordTile, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { ScalesRound } from './rounds.ts';
import { S } from './strings.ts';
import type { WeightWords } from './words.ts';

interface LabelsProps {
  round: ScalesRound;
  env: StageEnv;
  api: StageApi;
  words: WeightWords;
  /** Kilograms and grams together are asked for in grams. */
  write(amount: number): string;
  onRight(): void;
}

export function Labels({ round: { labels, left }, env, api, words, write, onRight }: LabelsProps) {
  const { t } = useLocale();
  /** The hints for the weights do not count here. */
  const [before] = useState(env.hint);
  const choices = useChoices({ env: { ...env, hint: env.hint - before }, api, ids: labels.map(String), answerId: String(left[0].value), question: 'label', onRight });
  return (
    <div className="scales-labels" role="group" aria-label={t(S.labels)}>
      <FitPieces count={labels.length} gap={16} aspect={2.1} max={300}>
        {labels.map((label) => (
          <WordTile key={label} text={write(label)} label={words.say(label)} state={choices.stateOf(String(label))} onPress={(tile) => choices.choose(String(label), tile)} paint="yellow" />
        ))}
      </FitPieces>
    </div>
  );
}
