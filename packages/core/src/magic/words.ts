import { searchKey } from '../lang.ts';

/* Comparing words across three languages, without a dictionary and without a network. */

export interface Token {
  text: string;
  key: string;
  /** What stands between the previous word and this one. */
  gap: string;
}

/** Words and numbers in reading order. "KG2" and "و6" become two tokens each. */
export function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let end = 0;
  for (const match of text.matchAll(/[0-9٠-٩۰-۹]+|[\p{L}\p{M}]+/gu)) {
    tokens.push({ text: match[0], key: searchKey(match[0]), gap: text.slice(end, match.index) });
    end = match.index + match[0].length;
  }
  return tokens;
}

/** The value of digits in Western, Arabic or Persian form. */
export function digitsValue(text: string): number | null {
  if (!/^[0-9٠-٩۰-۹]+$/.test(text)) return null;
  return Number(Array.from(text, (char) => (char <= '9' ? char : String(char.codePointAt(0)! & 0xf))).join(''));
}

const ARABIC_START = /^[\u0600-\u06FF]/;
/** "and" or "so", then "with", "for", "like" or "the": Arabic writes them together with the word. */
const ARABIC_PREFIXES = ['', 'و', 'ف'].flatMap((and) => ['', 'ب', 'ل', 'ك', 'ال', 'لل', 'بال', 'كال'].map((rest) => and + rest)).filter(Boolean);

/**
 * The word itself, then what is left without each possible Arabic prefix. Some of
 * these are not words at all, which is harmless: they are only looked up.
 */
export function stems(key: string): string[] {
  if (!ARABIC_START.test(key)) return [key];
  const cut = ARABIC_PREFIXES.filter((prefix) => key.startsWith(prefix) && key.length - prefix.length >= (/(?:ال|لل)$/.test(prefix) ? 2 : 3));
  return [key, ...cut.map((prefix) => key.slice(prefix.length))];
}

const PLURALS: [RegExp, string][] = [
  [/ies$/, 'y'],
  [/(s|x|z|ch|sh|o)es$/, '$1'],
  [/([^s])s$/, '$1'],
  [/(?<=u)x$/, ''],
  [/aux$/, 'al'],
  [/(?<=..)ات$/, ''],
  [/(?<=..)ه$/, ''],
];

/** Forms under which singular and plural meet: "animaux" and "animal", "السيارات" and "سيارة". */
export function variants(key: string): string[] {
  const forms = stems(key);
  return [...new Set([...forms, ...forms.flatMap((form) => PLURALS.filter(([ending]) => ending.test(form)).map(([ending, to]) => form.replace(ending, to)))])];
}

export interface WordSet {
  has(key: string): boolean;
}
export interface WordMap<T> extends WordSet {
  get(key: string): T | undefined;
}

const readList = (list: string) => list.trim().split(/\s+/).map(searchKey);

/**
 * Reads a list such as `'count compter عد'`. Lists are read when they are first
 * needed, because every child starts the app and few of them write requests.
 */
export function wordSet(list: string): WordSet {
  let words: Set<string> | undefined;
  return { has: (key) => (words ??= new Set(readList(list))).has(key) };
}

/** Finds the value whose list contains a word. */
export function wordMap<T>(lists: () => readonly (readonly [T, string])[]): WordMap<T> {
  let words: Map<string, T> | undefined;
  const all = () => (words ??= new Map(lists().flatMap(([value, list]) => readList(list).map((word) => [word, value] as const))));
  return { has: (key) => all().has(key), get: (key) => all().get(key) };
}

/** `{ fr: 'french français', … }` finds the id that a word stands for. */
export function dictionary<T extends string>(lists: Partial<Record<T, string>>): WordMap<T> {
  return wordMap(() => Object.entries(lists) as [T, string][]);
}
