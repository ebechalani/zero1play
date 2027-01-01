import { useMemo } from 'react';
import { useLocale } from '@zero1/i18n';
import { S, SIGNS, WORDS } from './strings.ts';
import { partsOf, type Unit } from './units.ts';

const NAMES = { metric: { large: 'kg', small: 'g' }, imperial: { large: 'lb', small: 'oz' } } as const;
/** A number and its unit stay on one line. */
const NO_BREAK = '\u00A0';

/** How weights are written, and how they are said, in the language of the child. */
export function useWeightWords(unit: Unit) {
  const locale = useLocale();
  return useMemo(() => {
    const { t, n, spoken, spokenCount } = locale;
    if (unit === 'plain') {
      const write = (amount: number) => n(amount);
      return { write, writeSmall: write, say: write, onWeight: (amount: number) => ({ number: n(amount), sign: '' }) };
    }
    const names = NAMES[unit];
    const parts = (amount: number) => {
      const { large, small } = partsOf(amount, unit);
      return [{ count: large, name: names.large }, { count: small, name: names.small }].filter(({ count }) => count > 0);
    };
    return {
      /** For the eye: 1 kg 250 g. */
      write: (amount: number) => parts(amount).map(({ count, name }) => `${n(count)}${NO_BREAK}${t(SIGNS[name])}`).join(' '),
      /** All of it in the small unit: 1250 g. */
      writeSmall: (amount: number) => `${n(amount)}${NO_BREAK}${t(SIGNS[names.small])}`,
      /** For the ear: 1 kilogram and 250 grams. */
      say(amount: number): string {
        const [first, second] = parts(amount).map(({ count, name }) => spokenCount(WORDS[name], count));
        return second === undefined ? first : spoken(S.both, { large: first, small: second });
      },
      /** A weight is either so many large or so many small units. */
      onWeight(amount: number) {
        const [{ count, name }] = parts(amount);
        return { number: n(count), sign: t(SIGNS[name]) };
      },
    };
  }, [unit, locale]);
}
export type WeightWords = ReturnType<typeof useWeightWords>;
