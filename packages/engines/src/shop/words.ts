import { useMemo } from 'react';
import { useLocale } from '@zero1/i18n';
import { isNote, SYSTEMS, writePrice, writeValue, type Money } from './money.ts';
import { S, WORDS } from './strings.ts';

/** How amounts are written, and how they are said, in the language of the child. */
export function useMoneyWords(money: Money) {
  const locale = useLocale();
  return useMemo(() => {
    const { t, n, spoken, spokenCount } = locale;
    const { unit } = SYSTEMS[money];
    const say = (amount: number): string => {
      if (money === 'play') return n(amount);
      // Nobody counts thousands on an empty tray.
      if (money === 'lira') return amount === 0 ? n(0) : spokenCount(WORDS.lira, amount / unit);
      const [units, cents] = [Math.floor(amount / unit), amount % unit];
      const [large, small] = [spokenCount(WORDS[money], units), spokenCount(WORDS.cent, cents)];
      if (cents === 0) return large;
      return units === 0 ? small : spoken(S.both, { units: large, cents: small });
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
    };
  }, [money, locale]);
}
export type MoneyWords = ReturnType<typeof useMoneyWords>;
