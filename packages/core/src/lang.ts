import { z } from 'zod';

/** Languages supported from day one. Add a language here first, then follow the type errors. */
export const LANGS = ['en', 'fr', 'ar'] as const;
export type Lang = (typeof LANGS)[number];
export const zLang = z.enum(LANGS);

export interface LangInfo {
  id: Lang;
  /** Name written in the language itself, which is what we show in pickers. */
  nativeName: string;
  /** The same for places with little room. */
  shortName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
  /** BCP 47 tags to look for in speech synthesis, best first. */
  speech: string[];
}

export const LANG_INFO: Record<Lang, LangInfo> = {
  en: { id: 'en', nativeName: 'English', shortName: 'EN', englishName: 'English', dir: 'ltr', speech: ['en-GB', 'en-US', 'en'] },
  fr: { id: 'fr', nativeName: 'Français', shortName: 'FR', englishName: 'French', dir: 'ltr', speech: ['fr-FR', 'fr-CA', 'fr'] },
  ar: { id: 'ar', nativeName: 'العربية', shortName: 'ع', englishName: 'Arabic', dir: 'rtl', speech: ['ar-LB', 'ar-SA', 'ar-EG', 'ar'] },
};

/** Text in any subset of the supported languages. */
export const zLocalizedText = z.object({
  en: z.string().max(4000).optional(),
  fr: z.string().max(4000).optional(),
  ar: z.string().max(4000).optional(),
});
export type LocalizedText = z.infer<typeof zLocalizedText>;

/** Returns the text in `lang`, or in the first language that has it. Never throws. */
export function pickText(text: LocalizedText | null | undefined, lang: Lang): string {
  if (!text) return '';
  if (text[lang]?.trim()) return text[lang]!;
  for (const other of LANGS) if (text[other]?.trim()) return text[other]!;
  return '';
}

export function hasText(text: LocalizedText | null | undefined, lang: Lang): boolean {
  return Boolean(text?.[lang]?.trim());
}

const TASHKEEL = /[\u064B-\u0652\u0670\u06D6-\u06ED]/g;
const TATWEEL = /\u0640/g;

/** For whoever reads without vowel marks. The long line of "هـ" stays: without it, the letter looks like an Arabic five. */
export function withoutMarks(text: string): string {
  return text.replace(TASHKEEL, '');
}

/** The letters alone, to compare words. Resource names are stored fully vowelled. */
export function stripTashkeel(text: string): string {
  return withoutMarks(text).replace(TATWEEL, '');
}

/**
 * A form in which spellings of the same word are equal, for searching in all three
 * languages: lower case, no accents, no vowel marks, one kind of alef.
 */
export function searchKey(text: string): string {
  return stripTashkeel(text)
    .normalize('NFD')
    // Accents, and hamza and madda, which come loose from their letter here: "أرقام" and "ارقام" are the same word.
    .replace(/[\u0300-\u036f\u0653-\u0655]/g, '')
    .replace(/\u0671/g, '\u0627')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0649/g, '\u064A')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[’ʼ]/g, "'")
    .trim();
}

export type Numerals = 'western' | 'arabic';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Formats a whole number, using Arabic-Indic digits when asked to (Arabic only). */
export function formatNumber(value: number, lang: Lang, numerals: Numerals = 'western'): string {
  const text = String(value);
  if (lang !== 'ar' || numerals !== 'arabic') return text;
  return text.replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]);
}

/** First letter of a word for initial-sound activities. Skips the Arabic article. */
export function firstLetter(name: string, lang: Lang): string {
  let word = name.trim();
  if (lang === 'ar') word = stripTashkeel(word).replace(/^ال/, '');
  const first = Array.from(word)[0] ?? '';
  return lang === 'ar' ? first : first.toLocaleUpperCase(lang);
}

/** Replaces `{name}` placeholders. */
export function fillText(template: string, values: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}
