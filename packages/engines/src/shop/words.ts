import { useMemo } from 'react';
import { useLocale } from '@zero1/i18n';
import { hasCents, isNote, SYSTEMS, writePrice, writeValue, type Money } from './money.ts';
import { S, WORDS } from './strings.ts';

/** How amounts are written, and how they are said, in the language of the child. */
export function useMoneyWords(money: Money) {
  const locale = useLocale();
  return useMemo(() => {
    const { t, n, tn } = locale;
    const { unit } = SYSTEMS[money];
    const say = (amount: number): string => {
      if (money === 'play') return n(amount);
      if (money === 'lira') return tn(WORDS.lira, amount / unit);
      const [units, cents] = [Math.floor(amount / unit), amount % unit];
      const [large, small] = [tn(WORDS[money], units), tn(WORDS.cent, cents)];
      if (cents === 0) return large;
      return units === 0 ? small : t(S.both, { units: large, cents: small });
    };
    return {
      /** For the eye: 2,50 €. */
      write: (amount: number) => writePrice(money, amount, locale),
      /** For the ear: 2 euros and 50 cents. */
      say,
      /** What stands on a coin or a note. */
      onPiece: (value: number) => writeValue(money, value, locale),
      /** What a screen reader calls it. */
      nameOf: (value: number) => t(isNote(money, value) ? S.note : S.coin, { value: say(value) }),
      hasCents: hasCents(money),
    };
  }, [money, locale]);
}
export type MoneyWords = ReturnType<typeof useMoneyWords>;
