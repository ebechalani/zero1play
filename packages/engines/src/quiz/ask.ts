// What a round means on the stage and on paper: the texts behind its numbers.
import type { Lang } from '@zero1/core';
import { classOf, type WordClass } from './classes.ts';
import { questionsIn } from './lines.ts';
import type { GrammarRound, OwnRound, WorldRound } from './plan.ts';
import { SENTENCES } from './sentences.ts';
import { WORLD } from './world/index.ts';

export interface Answer {
  id: string;
  text: string;
  picture?: string;
}
export interface Ask {
  lang: Lang;
  question: string;
  answers: Answer[];
  rightId: string;
  /** A picture that belongs to the question. */
  picture?: string;
  /** One sentence more, for afterwards. */
  fact?: string;
}

export function askOf(round: OwnRound | WorldRound, lang: Lang): Ask {
  if (round.mode === 'own') {
    return { lang: round.lang, question: round.question, answers: round.answers.map((text, i) => ({ id: String(i), text })), rightId: String(round.right) };
  }
  const entry = WORLD[round.level][round.index];
  const [line, fact] = entry[lang];
  const [{ question, answers }] = questionsIn([line]);
  return { lang, question, fact, picture: entry.picture, rightId: '0', answers: round.order.map((i) => ({ id: String(i), text: answers[i], picture: entry.answers?.[i] })) };
}

export interface Word {
  text: string;
  /** Undefined for small words that nobody is asked about. */
  kind: WordClass | undefined;
  /** A comma or a full stop after it. */
  after: string;
}

export const wordsOf = ({ lang, level, index }: Pick<GrammarRound, 'lang' | 'level' | 'index'>): Word[] =>
  SENTENCES[lang][level][index].split(' ').map((token) => {
    const [, text, sign, after] = /^(.+)\/([a-z])(\W*)$/.exec(token)!;
    return { text, kind: classOf(sign), after };
  });

export const sentenceOf = (words: readonly Word[]) => words.map(({ text, after }) => text + after).join(' ');
