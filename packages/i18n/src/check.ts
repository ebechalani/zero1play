// What can be wrong with a text in three languages. For the tests of everything people read.
import { LANGS } from '@zero1/core';
import { ordersIn } from './orders.ts';
import type { Phrase } from './strings.ts';
import { unvowelledWords } from './vowels.ts';

/**
 * Whether an Arabic text is written with vowel marks, as children need it. Texts for
 * grown-ups have one here and there as well, where a word could be read in two ways.
 */
export function isForChildren(arabic: string): boolean {
  const words = arabic.match(/[\u0621-\u063A\u0641-\u0652\u0670\u0671]{3,}/g) ?? [];
  return words.length > 0 && unvowelledWords(arabic).length * 2 < words.length;
}

const placeholders = (text: string) => [...new Set(text.match(/\{\w+\}/g))].sort().join(' ');

export function phraseProblems(phrase: Phrase): string[] {
  const problems: string[] = [];
  // A form such as "two" exists in Arabic only.
  const langs = LANGS.filter((lang) => !phrase.form || phrase[lang]);
  for (const lang of langs) {
    const text = phrase[lang];
    if (!text.trim()) problems.push(`${lang}: missing`);
    // Parts of a sentence, such as " and ", may begin or end with one.
    if (/  /.test(text)) problems.push(`${lang}: a space too many`);
    if (/\p{Extended_Pictographic}/u.test(text)) problems.push(`${lang}: an emoji`);
    // Texts with a number may say "one" or "two" as a word.
    const [has, needs] = [placeholders(text), placeholders(phrase.en || phrase.ar)];
    if (!phrase.form && has !== needs) problems.push(`${lang}: has ${has || 'nothing'} to fill in, but English has ${needs || 'nothing'}`);
  }
  if (/[^\s?!…«][?!;»]/.test(phrase.fr)) problems.push('fr: no space before a sign');
  if (/[?;,]/.test(phrase.ar.replace(/\{\w+\}/g, ''))) problems.push('ar: a sign that is not Arabic');
  if (isForChildren(phrase.ar)) {
    const words = unvowelledWords(phrase.ar);
    if (words.length > 0) problems.push(`ar: vowel marks are missing in ${words.join(' ')}`);
    const orders = ordersIn(phrase.ar);
    if (orders.length > 0) problems.push(`ar: speaks to one boy in ${orders.join(' ')}, but "we" speaks to every child`);
  }
  return problems;
}
