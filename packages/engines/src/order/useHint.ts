// Help with one card. The first hint asks a question, the second one shows the card and says what is on it.
import { useEffect, useEffectEvent, useState } from 'react';
import type { LocalizedText } from '@zero1/core';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';

interface HintOptions {
  /** How many cards lie in the row. Nobody needs the same help again for the next card. */
  done: number;
  isWhole: boolean;
  question: LocalizedText | string;
  /** What is on the card that comes next. */
  answer: LocalizedText | string;
  /** The same for screen readers. */
  told: string;
  env: StageEnv;
  api: StageApi;
}

/** Whether the card that comes next glows. */
export function useHint({ done, isWhole, question, answer, told, env, api }: HintOptions): boolean {
  const { hint, reveal } = env;
  const [asked, setAsked] = useState({ hint, done });
  if (asked.hint !== hint) setAsked({ hint, done });
  const tell = useEffectEvent(() => {
    if (isWhole || reveal || hint === 0) return;
    void api.say(hint > 1 ? answer : question);
    if (hint > 1) api.announce(told);
  });
  useEffect(() => tell(), [hint]);
  return hint > 1 && asked.done === done && !reveal;
}

/** After the first hint so many of the cards that are left stay bright: always fewer than there are, as long as there is a choice. */
export const brightOf = (left: number) => (left > 3 ? 3 : 2);
