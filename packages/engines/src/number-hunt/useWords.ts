import type { LocalizedText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { exampleFor, fits, SIGN, SIGNS, type Equation, type Quest, type Reason, type Sign, type Stone, equationOf } from './stones.ts';
import { LEFT, QUESTS, S, SIGN_WORDS, SPOKEN_SIGNS, TIPS } from './strings.ts';

const SIGN_OF = new Map<string, Sign | 'equals'>([...SIGNS.map((sign) => [SIGN[sign], sign] as const), ['=', 'equals']]);

/** What the garden says and writes. A sum is written from left to right in every language, also in the middle of an Arabic line. */
export function useWords(quest: Quest) {
  const { t, n, tn, listOf, spoken, spokenCount } = useLocale();
  const { rule, number } = quest;
  const written = (equation: Equation) => `\u2066\u202D${equation.map((part) => (typeof part === 'number' ? n(part) : part)).join('\u00A0')}\u202C\u2069`;
  const said = (equation: Equation) => equation.map((part) => (typeof part === 'number' ? n(part) : spoken(SPOKEN_SIGNS[SIGN_OF.get(part)!]))).join(' ');
  type Write = typeof written;
  type Tell = (text: LocalizedText, values?: Record<string, string>) => string;

  const reasonWith = (reason: Reason, write: Write, tell: Tell): string => {
    if (reason.type === 'equation') return write(reason.equation);
    if (reason.type === 'left') return tell(S.left, { sum: write(reason.equation), rest: n(reason.rest) });
    if (reason.type === 'between') return tell(S.between, { value: n(reason.value), low: n(reason.low), high: n(reason.high) });
    if (reason.type === 'bigger') return tell(S.bigger, { value: n(reason.value), n: n(reason.number) });
    return tell(S.one, { one: n(1) });
  };

  const tipWith = (left: readonly Stone[], write: Write, tell: Tell): string => {
    if (rule === 'primes') return tell(TIPS.primes);
    if (rule === 'multiples') {
      if (number === 2) return tell(TIPS.even, { digits: listOf([0, 2, 4, 6, 8].map(n)) });
      if (number === 5) return tell(TIPS.five, { zero: n(0), five: n(5) });
      if (number === 10) return tell(TIPS.ten, { zero: n(0) });
      if (number === 3 || number === 9) return tell(TIPS.digits, { n: n(number) });
    }
    const sign = rule === 'equal' ? left.find((stone) => fits(quest, stone))?.sign : 'plus';
    const examples = exampleFor(quest, sign);
    const list = listOf((examples.length > 0 ? examples : exampleFor(quest, 'plus')).map(write));
    return tell(TIPS[rule], { n: n(number), list });
  };

  const values = { n: n(number), one: n(1) };
  return {
    sign: t(SIGN_WORDS[rule], values),
    quest: spoken(QUESTS[rule], values),
    /** The name of a stone for screen readers. */
    name: (stone: Stone) => said(equationOf(stone)),
    reason: (reason: Reason) => reasonWith(reason, written, t),
    spokenReason: (reason: Reason) => reasonWith(reason, said, spoken),
    /** `left`: the stones that still have to be found. */
    tip: (left: readonly Stone[]) => tipWith(left, written, t),
    spokenTip: (left: readonly Stone[]) => `${spokenCount(LEFT, left.length)} ${tipWith(left, said, spoken)}`,
    left: (count: number) => tn(LEFT, count),
  };
}
