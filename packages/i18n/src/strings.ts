import { fillText, LANGS, pickText, withoutMarks, type Lang, type LocalizedText } from '@zero1/core';

/** An interface text with a stable id, so administrators can reword it without a new app. */
export interface Phrase {
  id: string;
  en: string;
  fr: string;
  ar: string;
  /** Set for one form of a text that depends on a number. Languages that do not have the form are empty. */
  form?: Intl.LDMLPluralRule;
}
type Entry = Pick<Phrase, Lang>;

/** Plural forms per language, as defined by Unicode: Arabic uses zero, one, two, few, many and other. */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export interface PluralPhrase {
  id: string;
  forms: Record<Lang, PluralForms>;
}

const registry = new Map<string, Phrase>();
/** Every phrase declared so far, for the translation screen of the admin portal. */
export function allPhrases(): Phrase[] {
  return [...registry.values()];
}

/**
 * Declares the texts of one feature:
 *   export const S = defineStrings('home', { play: { en: 'Play', fr: 'Jouer', ar: 'لِنَلْعَبْ' } });
 * Every text exists in all three languages, or it does not compile.
 */
export function defineStrings<const T extends Record<string, Entry>>(feature: string, entries: T): { [K in keyof T]: Phrase } {
  const out = {} as { [K in keyof T]: Phrase };
  for (const key of Object.keys(entries) as (keyof T)[]) {
    out[key] = { id: `${feature}.${String(key)}`, ...entries[key] };
    registry.set(out[key].id, out[key]);
  }
  return out;
}

const FORMS = ['zero', 'one', 'two', 'few', 'many', 'other'] as const;

/** Texts that depend on a number. Write the number as `{count}`. */
export function definePlural(id: string, forms: Record<Lang, PluralForms>): PluralPhrase {
  for (const form of FORMS) {
    const [en = '', fr = '', ar = ''] = [forms.en[form], forms.fr[form], forms.ar[form]];
    if (en || fr || ar) registry.set(`${id}.${form}`, { id: `${id}.${form}`, en, fr, ar, form });
  }
  return { id, forms };
}

export interface TranslateOptions {
  lang: Lang;
  /** Keep Arabic vowel marks. Arabic words also stand in the texts of other languages. */
  tashkeel: boolean;
  /** Replacements published by an administrator, by phrase id. */
  overrides?: ReadonlyMap<string, LocalizedText>;
}

export type Translatable = Phrase | LocalizedText | string | null | undefined;

const NO_BREAK = '\u00A0';
/**
 * What keyboards do not have: the curved apostrophe, and the space before French signs
 * that keeps a lonely question mark from standing on a line of its own.
 */
export function typeset(text: string, lang: Lang): string {
  if (lang === 'ar') return text;
  const curved = text.includes("'") ? text.replace(/(?<=\p{L})'/gu, '’') : text;
  return lang === 'fr' ? curved.replace(/ (?=[?!:;»])/g, NO_BREAK).replace(/« /g, `«${NO_BREAK}`) : curved;
}

export function translate(text: Translatable, options: TranslateOptions, values?: Record<string, string | number>): string {
  if (text === null || text === undefined) return '';
  let result: string;
  if (typeof text === 'string') result = text;
  else {
    const override = 'id' in text ? options.overrides?.get(text.id) : undefined;
    result = pickText(override?.[options.lang] ? override : text, options.lang);
  }
  if (values) result = fillText(result, values);
  return typeset(options.tashkeel ? result : withoutMarks(result), options.lang);
}

const rules = new Map<Lang, Intl.PluralRules>(LANGS.map((lang) => [lang, new Intl.PluralRules(lang)]));
export function pluralForm(phrase: PluralPhrase, count: number, lang: Lang, overrides?: TranslateOptions['overrides']): string {
  const forms = phrase.forms[lang];
  const wanted = rules.get(lang)!.select(count);
  const form = forms[wanted] === undefined ? 'other' : wanted;
  return overrides?.get(`${phrase.id}.${form}`)?.[lang] || forms[form]!;
}
