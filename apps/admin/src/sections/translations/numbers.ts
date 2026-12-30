// For which numbers a language uses one of its forms: "1 star", but "2 stars".
import type { Lang } from '@zero1/core';
import type { Locale, Phrase } from '@zero1/i18n';
import { S } from './strings.ts';

type Form = NonNullable<Phrase['form']>;
/** Far enough to see what comes back with every hundred, as in Arabic. */
const FAR = 500;
/** No form that comes back is in use for so many numbers in a row. */
const ENDLESS = 100;

/** The numbers of a form, as stretches from the first to the last. `forms` are all that the text has in this language. */
export function stretchesOf(lang: Lang, forms: readonly Form[], form: Form): [from: number, to: number][] {
  const rules = new Intl.PluralRules(lang);
  const found: [number, number][] = [];
  for (let number = 0; number < FAR; number++) {
    const wanted = rules.select(number);
    // What has no form of its own takes the general one, just as in the app.
    if ((forms.includes(wanted) ? wanted : 'other') !== form) continue;
    const last = found.at(-1);
    if (last?.[1] === number - 1) last[1] = number;
    else found.push([number, number]);
  }
  return found;
}

/** The same in words: "0, 2 and more", or "3 to 10, 103 to 110 …". */
export function numbersOf(lang: Lang, forms: readonly Form[], form: Form, { t, n }: Pick<Locale, 't' | 'n'>): string {
  const all = stretchesOf(lang, forms, form);
  const again = all.findIndex(([from]) => from >= ENDLESS);
  // Two of them show what comes back.
  const shown = again < 0 ? all : all.slice(0, Math.max(2, again + 1));
  const words = shown.map(([from, to]) => {
    if (from === to) return n(from);
    if (to - from >= ENDLESS) return t(S.andMore, { from: n(from) });
    return t(to - from === 1 ? S.and : S.to, { from: n(from), to: n(to) });
  });
  return words.join(t(S.comma)) + (again < 0 ? '' : ' …');
}
