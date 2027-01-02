import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { formatNumber, LANG_INFO, withoutMarks, type Lang, type LocalizedText, type Numerals } from '@zero1/core';
import { canDrawVowelMarks, useCanDrawVowelMarks } from './marks.ts';
import { pluralForm, translate, type PluralPhrase, type Translatable } from './strings.ts';

export interface Locale {
  lang: Lang;
  dir: 'ltr' | 'rtl';
  numerals: Numerals;
  tashkeel: boolean;
  /** Text in the current language. `t(S.hello, { name })` fills placeholders. */
  t(text: Translatable, values?: Record<string, string | number>): string;
  /** The same text for reading aloud. Arabic keeps its vowel marks, because the voice needs them. */
  spoken(text: Translatable, values?: Record<string, string | number>): string;
  /** Text that depends on a number: `tn(P.stars, 3)`. */
  tn(phrase: PluralPhrase, count: number, values?: Record<string, string | number>): string;
  /** The same for reading aloud. */
  spokenCount(phrase: PluralPhrase, count: number, values?: Record<string, string | number>): string;
  /** A whole number in the chosen digits. */
  n(value: number): string;
  /** Several things one after the other, with the comma of the language. */
  listOf(things: readonly string[]): string;
}

/** An Arabic word on a page in another language. Whether this browser can place its marks is only asked when there is one. */
function legible(text: string): string {
  const bare = withoutMarks(text);
  return bare === text || canDrawVowelMarks() ? text : bare;
}

function createLocale(lang: Lang, numerals: Numerals, tashkeel: boolean, overrides?: ReadonlyMap<string, LocalizedText>): Locale {
  const options = { lang, tashkeel, overrides };
  const aloud = { ...options, tashkeel: true };
  const n = (value: number) => formatNumber(value, lang, numerals);
  const counted = (phrase: PluralPhrase, count: number, how: typeof options, values?: Record<string, string | number>) =>
    translate(pluralForm(phrase, count, lang, overrides), how, { count: n(count), ...values });
  return {
    lang,
    dir: LANG_INFO[lang].dir,
    numerals,
    tashkeel,
    n,
    listOf: (things) => things.join(lang === 'ar' ? '، ' : ', '),
    t: (text, values) => (lang === 'ar' ? translate(text, options, values) : legible(translate(text, options, values))),
    spoken: (text, values) => translate(text, aloud, values),
    tn: (phrase, count, values) => counted(phrase, count, options, values),
    spokenCount: (phrase, count, values) => counted(phrase, count, aloud, values),
  };
}

const LocaleContext = createContext<Locale>(createLocale('en', 'western', true));
const OverridesContext = createContext<ReadonlyMap<string, LocalizedText> | undefined>(undefined);

export interface LocaleProviderProps {
  lang: Lang;
  /** What is left out stays as it is around this provider. */
  numerals?: Numerals;
  tashkeel?: boolean;
  overrides?: ReadonlyMap<string, LocalizedText>;
  children: ReactNode;
}

/** Sets the language below it. Activities use their own provider, so interface and activity languages are independent. */
export function LocaleProvider({ lang, numerals, tashkeel, overrides, children }: LocaleProviderProps) {
  const around = useContext(LocaleContext);
  const wordings = useContext(OverridesContext);
  const digits = numerals ?? around.numerals;
  // Better no vowel marks than marks in the wrong places.
  const canDraw = useCanDrawVowelMarks(lang === 'ar');
  const marks = (tashkeel ?? around.tashkeel) && canDraw;
  const reworded = overrides ?? wordings;
  const locale = useMemo(() => createLocale(lang, digits, marks, reworded), [lang, digits, marks, reworded]);
  return (
    <OverridesContext value={reworded}>
      <LocaleContext value={locale}>{children}</LocaleContext>
    </OverridesContext>
  );
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

/** Shortcut for the most common need. */
export function useT(): Locale['t'] {
  return useContext(LocaleContext).t;
}
