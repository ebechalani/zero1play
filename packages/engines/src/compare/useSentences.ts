import { useMemo } from 'react';
import type { LocalizedText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import type { Value } from './sides.ts';
import { S } from './strings.ts';
import { numberWord, smooth, type Role } from './words.ts';

/** Up to here a sentence on the screen has words, and above it digits, which are shorter. */
const IN_WORDS = 20;
/** Keeps what is written from left to right in one piece in the middle of an Arabic line. */
const ltr = (text: string) => `\u2066${text}\u2069`;
const SIGNS = { plus: '+', minus: '−', times: '×' };

/** A sentence for the eyes and one for the ears. */
export interface Sentence {
  shown: string;
  spoken: string;
}

export function useSentences() {
  const { n, t, spoken, lang, numerals } = useLocale();
  return useMemo(() => {
    const comma = lang === 'en' ? '.' : lang === 'ar' && numerals === 'arabic' ? '٫' : ',';
    /** 0.35 with the comma and the digits of the reader. */
    const digits = ({ value, per }: Pick<Value, 'value' | 'per'>) =>
      per === 1 ? n(value) : n(Math.floor(value / per)) + comma + [...String(value % per).padStart(per === 10 ? 1 : 2, '0')].map((digit) => n(Number(digit))).join('');
    const written = (side: Value) => (side.sum ? `${n(side.sum.a)} ${SIGNS[side.sum.sign]} ${n(side.sum.b)}` : digits(side));
    const said = (side: Value, role: Role, isLast: boolean) => {
      if (side.sum) return spoken(S[side.sum.sign], { a: numberWord(side.sum.a, lang), b: numberWord(side.sum.b, lang) });
      return side.per === 1 ? numberWord(side.value, lang, role, isLast) : digits(side);
    };
    const begin = (text: string) => text.charAt(0).toLocaleUpperCase(lang) + text.slice(1);

    /** Two sides, compared. `role` is what the second number does in an Arabic sentence. */
    const compared = (phrase: LocalizedText, a: Value, b: Value, role: Role = 'after-min'): Sentence => {
      const words = { a: said(a, 'subject', false), b: said(b, role, true) };
      const isShort = [a, b].every(({ value, per, sum }) => per === 1 && !sum && value <= IN_WORDS);
      return {
        shown: begin(isShort ? smooth(t(phrase, words)) : t(phrase, { a: ltr(written(a)), b: ltr(written(b)) })),
        spoken: begin(smooth(spoken(phrase, words))),
      };
    };
    const whole = (value: number): Value => ({ value, per: 1, sum: null });
    return {
      written,
      digits,
      compared,
      counts: (phrase: LocalizedText, a: number, b: number, role?: Role) => compared(phrase, whole(a), whole(b), role),
      /** Something about one number. */
      about: (phrase: LocalizedText, a: number): Sentence => {
        const word = numberWord(a, lang, 'subject', false);
        return { shown: begin(t(phrase, { a: a <= IN_WORDS ? word : n(a) })), spoken: begin(spoken(phrase, { a: word })) };
      },
      /** A side alone, for the ears. */
      name: (side: Value) => said(side, 'subject', true),
    };
  }, [n, t, spoken, lang, numerals]);
}
