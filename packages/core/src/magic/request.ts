import { stripTashkeel, type Lang } from '../lang.ts';
import type { AgeRange, Difficulty, EngineId } from '../schema/index.ts';
import {
  AGE_FILLERS,
  AGES,
  ALSO_TOPICS,
  BEFORE_TO,
  ENGINE_WORDS,
  FILLERS,
  FRENCH_CLASSES,
  GRADES,
  JOINERS,
  KINDERGARTEN,
  LANGUAGES,
  LEVELS,
  LOOK_WORDS,
  MANY_ACTIVITIES,
  NOT_COUNTED,
  NUMBERS,
  ORDINALS,
  PEOPLE,
  PEOPLE_ADJECTIVES,
  SINGLE_ACTIVITY,
  THEMES,
  TO,
  TWO_ACTIVITIES,
  UP_TO,
  YEARS,
  type ThemeHint,
} from './vocabulary.ts';
import { digitsValue, stems, tokenize, type Token, type WordMap, type WordSet } from './words.ts';

/** What was understood. Null means that the sentence does not say, so nothing is made up. */
export interface TeacherRequest {
  /** Language of the sentence itself, a good default when `lang` is null. */
  writtenIn: Lang;
  /** How many activities. */
  count: number | null;
  /** Language the activities should be in. */
  lang: Lang | null;
  /** Youngest and oldest child. Both are the same for a single age. */
  age: AgeRange | null;
  /** Numbers to practise, such as 1 to 10. */
  range: [from: number, to: number] | null;
  difficulty: Difficulty | null;
  /** Words that say what the pictures should show, in reading order. `matchResources` looks them up. */
  topicWords: string[];
  /** Games that the sentence asks for, in reading order. */
  engineHints: EngineId[];
  /** A setting such as `farm` or `space`. `themeForRequest` finds a theme of the catalogue for it. */
  themeHint: ThemeHint | null;
}

interface Word extends Token {
  /** For numbers in digits or letters. */
  value: number | null;
  /** Arabic "وعشرة": the word brings its own "and". */
  andInside: boolean;
  /** Set once the word is understood, so it is not read twice. */
  understood: boolean;
}

/**
 * Reads a teacher's sentence in English, French or Arabic with fixed rules and
 * word lists. This is not artificial intelligence and never goes online: it finds
 * numbers, ages, languages, games and topics, and the interface shows them to the
 * teacher, who corrects what was misunderstood.
 */
export function parseTeacherRequest(text: string): TeacherRequest {
  const words = readWords(text);
  const writtenIn = languageOf(words);
  const age = readAge(words);
  const range = readRange(words);
  const count = readCount(words);
  const lang = readFirst(words, LANGUAGES);
  const level = readFirst(words, LEVELS);
  const { engineHints, alsoTopics } = readEngines(words);
  if (range && engineHints.length === 0) engineHints.push('counting');
  const { themeHint, topicWords } = readTopics(words);
  return {
    writtenIn,
    count,
    lang,
    age,
    range,
    difficulty: level && (Number(level) as Difficulty),
    topicWords: topicWords.length > 0 ? topicWords : alsoTopics,
    engineHints,
    themeHint,
  };
}

function lookUp<T>(map: WordMap<T>, word: Pick<Word, 'key'> | undefined): T | undefined {
  const stem = word && stems(word.key).find((one) => map.has(one));
  return stem === undefined ? undefined : map.get(stem);
}

function isIn(set: WordSet, word: Word | undefined): boolean {
  return word !== undefined && stems(word.key).some((one) => set.has(one));
}

function understand(words: readonly Word[], from: number, to = from): void {
  for (const word of words.slice(from, to + 1)) word.understood = true;
}

function readWords(text: string): Word[] {
  const words: Word[] = [];
  for (const token of tokenize(text)) {
    // "إعداد" (preparing) and "أعداد" (numbers) only differ in the hamza, which comparable words leave out.
    if (stripTashkeel(token.text).endsWith('إعداد')) continue;
    const digits = digitsValue(token.text);
    const value = digits ?? lookUp(NUMBERS, token) ?? null;
    const andInside = digits === null && value !== null && /^و(?!احد)/.test(token.key);
    const before = words.at(-1);
    const joined = digits === null && before && digitsValue(before.text) === null && /^[\s-]*$/.test(token.gap) ? joinNumbers(before, token.key, value, andInside) : null;
    if (joined === null) words.push({ ...token, value, andInside, understood: false });
    else before!.value = joined;
  }
  return words;
}

/** "vingt-cinq", "twenty five", "خمسة عشر" and "خمسة وعشرين" are one number each. */
function joinNumbers({ key, value: first }: Word, nextKey: string, next: number | null, andInside: boolean): number | null {
  if (first === null || next === null || first === 0 || next === 0) return null;
  const arabic = /[\u0600-\u06FF]/.test(nextKey);
  if (arabic) {
    if (first < 10 && next === 10 && !andInside) return first + 10;
    return first < 10 && next >= 20 && next < 100 && andInside ? first + next : null;
  }
  if (key === 'quatre' && next === 20) return 80;
  if (key === 'dix' && next >= 7 && next <= 9) return first + next;
  if (first === 1 && next === 100) return 100;
  const tens = first >= 20 && first < 100 && first % 10 === 0;
  return tens && (next < 10 || (next < 20 && (first === 60 || first === 80))) ? first + next : null;
}

function languageOf(words: readonly Word[]): Lang {
  if (words.filter(({ key }) => /[\u0600-\u06FF]/.test(key)).length > words.length / 2) return 'ar';
  const share = (lang: Lang) => words.filter(({ key }) => FILLERS[lang].has(key)).length;
  return share('fr') > share('en') ? 'fr' : 'en';
}

/** One number, or several that belong together: "4", "4-6", "4 to 6", "3, 4 and 5", "بين ٤ و٦". */
function spanAt(words: readonly Word[], start: number): { low: number; high: number; end: number } | null {
  const isFree = (word: Word | undefined) => word !== undefined && word.value !== null && !word.understood;
  if (!isFree(words[start])) return null;
  let last = start;
  while (isFree(words[last + 1]) && /^\s*[,،]\s*$/.test(words[last + 1].gap)) last += 1;
  let end = last + 1;
  while (end <= last + 2 && isIn(JOINERS, words[end]) && words[end].value === null) end += 1;
  // A comma alone may also separate two thoughts: "age 5, 3 games".
  const together = end > last + 1 || words[end]?.andInside || /^\s*[-–—/]\s*$/.test(words[end]?.gap ?? '');
  if (!isFree(words[end]) || !together) end = start;
  const values = words.slice(start, end + 1).flatMap((word) => word.value ?? []);
  return { low: Math.min(...values), high: Math.max(...values), end };
}

function readAge(words: readonly Word[]): AgeRange | null {
  const found: AgeRange[] = [];
  words.forEach((word, index) => {
    if (word.understood) return;
    const school = schoolAges(words, index);
    if (school) {
      found.push(school.ages);
      understand(words, index, index + school.length - 1);
      return;
    }
    const ordinal = lookUp(ORDINALS, word);
    const span = spanAt(words, index) ?? (ordinal ? { low: ordinal, high: ordinal, end: index } : null);
    if (!span || span.low < 2 || span.high > 14) return;
    let before = index - 1;
    while (isIn(AGE_FILLERS, words[before])) before -= 1;
    const years = word.value !== null && isIn(YEARS, words[span.end + 1]);
    if (!years && !isIn(AGES, words[before])) return;
    found.push([span.low, span.high]);
    understand(words, index, years ? span.end + 1 : span.end);
  });
  return found.length === 0 ? null : [Math.min(...found.map(([from]) => from)), Math.max(...found.map(([, to]) => to))];
}

/** Teachers often name the class instead of the age: "KG2", "grade 3", "CE1", "الصف الثاني". */
function schoolAges(words: readonly Word[], index: number): { ages: AgeRange; length: number } | null {
  const [word, next] = [words[index], words[index + 1]];
  const rankOf = (one: Word | undefined) => one?.value ?? lookUp(ORDINALS, one) ?? 0;
  const rank = rankOf(next);
  if (isIn(KINDERGARTEN, word)) return rank >= 1 && rank <= 3 ? { ages: [rank + 2, rank + 3], length: 2 } : { ages: [3, 6], length: 1 };
  if (isIn(GRADES, word) && rank >= 1 && rank <= 7) return { ages: [rank + 5, rank + 6], length: 2 };
  const before = lookUp(ORDINALS, word) ?? 0;
  if (before >= 1 && before <= 7 && next?.key === 'grade') return { ages: [before + 5, before + 6], length: 2 };

  const pairs = [next?.gap === '' && `${word.key}${next.key}`, next && `${word.key}_${next.key}`];
  const pair = pairs.find((name) => name && Object.hasOwn(FRENCH_CLASSES, name));
  if (pair) return { ages: FRENCH_CLASSES[pair], length: 2 };
  return word.key === 'cp' ? { ages: FRENCH_CLASSES.cp, length: 1 } : null;
}

function readRange(words: readonly Word[]): [number, number] | null {
  for (let index = 0; index < words.length; index++) {
    const span = spanAt(words, index);
    if (!span) continue;
    // "3 to 5 games" is about games.
    if (span.low < span.high && !isActivity(words[span.end + 1])) {
      understand(words, index, span.end);
      return [span.low, span.high];
    }
    const [before, last] = [words[index - 2], words[index - 1]];
    const upTo = isIn(UP_TO, last) || (isIn(TO, last) && (isIn(BEFORE_TO, before) || lookUp(ENGINE_WORDS, before) === 'counting'));
    if (upTo && span.high > 1) {
      understand(words, index);
      return [1, span.high];
    }
  }
  return null;
}

function isActivity(word: Word | undefined): boolean {
  return [SINGLE_ACTIVITY, TWO_ACTIVITIES, MANY_ACTIVITIES].some((set) => isIn(set, word));
}

function readCount(words: readonly Word[]): number | null {
  let single = false;
  for (let index = 0; index < words.length; index++) {
    if (!isActivity(words[index])) continue;
    // Adjectives may stand in between: "five fun French games".
    for (let before = index - 1; before >= Math.max(0, index - 4); before--) {
      const word = words[before];
      if (isIn(PEOPLE, word) || isIn(NOT_COUNTED, word) || isActivity(word)) break;
      if (word.value === null || word.understood) continue;
      understand(words, before);
      return word.value;
    }
    if (isIn(TWO_ACTIVITIES, words[index])) return 2;
    single ||= isIn(SINGLE_ACTIVITY, words[index]);
  }
  return single ? 1 : null;
}

/** The first word that is in the list. Others from the same list are understood too, so they do not become topics. */
function readFirst<T>(words: readonly Word[], map: WordMap<T>): T | null {
  let first: T | null = null;
  for (const word of words) {
    const value = word.understood ? undefined : lookUp(map, word);
    if (value === undefined) continue;
    first ??= value;
    word.understood = true;
  }
  return first;
}

function readEngines(words: readonly Word[]): { engineHints: EngineId[]; alsoTopics: string[] } {
  const engineHints = new Set<EngineId>();
  const alsoTopics: string[] = [];
  words.forEach((word, index) => {
    if (word.understood) return;
    const pair = ENGINE_WORDS.get(`${word.key}_${words[index + 1]?.key}`);
    const engine = pair ?? lookUp(ENGINE_WORDS, word);
    if (!engine) return;
    engineHints.add(engine);
    understand(words, index, pair ? index + 1 : index);
    if (isIn(ALSO_TOPICS, word)) alsoTopics.push(display(word));
  });
  return { engineHints: [...engineHints], alsoTopics };
}

function readTopics(words: readonly Word[]): { themeHint: ThemeHint | null; topicWords: string[] } {
  const isFiller = (word: Word | undefined) => word !== undefined && Object.values(FILLERS).some((set) => isIn(set, word));
  const settings = words.flatMap((word, index) => {
    const theme = lookUp(THEMES, word);
    return theme ? [{ word, theme, isLook: isLook(words, index, isFiller) }] : [];
  });
  const look = settings.find((one) => one.isLook);

  const topics = words.filter(
    (word, index) =>
      !word.understood &&
      word.value === null &&
      word.key.length > 1 &&
      !isFiller(word) &&
      !isIn(PEOPLE, word) &&
      !(isIn(PEOPLE_ADJECTIVES, word) && isIn(PEOPLE, words[index + 1])),
  );
  // "Fruits with a space theme" is about fruits. "Sur le thème de l'espace" alone is about space.
  const pictures = topics.filter((word) => word !== look?.word);
  const topicWords = [...new Set((pictures.length > 0 ? pictures : topics).map(display))];
  return { themeHint: (look ?? settings[0])?.theme ?? null, topicWords };
}

/** Is a word such as "theme" or "décor" right next to this one, or only divided from it by small words? */
function isLook(words: readonly Word[], index: number, isFiller: (word: Word | undefined) => boolean): boolean {
  if (isIn(LOOK_WORDS, words[index + 1])) return true;
  let before = index - 1;
  while (before >= index - 3 && isFiller(words[before]) && !isIn(LOOK_WORDS, words[before])) before -= 1;
  return before >= index - 4 && isIn(LOOK_WORDS, words[before]);
}

/** The word as the interface shows it: "بالفواكه" and "للفواكه" both read "الفواكه". */
function display(word: Word): string {
  return stripTashkeel(word.text)
    .toLowerCase()
    .replace(/^[وف]?(?:[بك]ال|لل|ال)(?=.{3,}$)/, 'ال');
}
