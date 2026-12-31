// Big and small letters, and the forms that Arabic letters have inside a word.
import { pickText, stripTashkeel, type Difficulty, type Lang, type Resource, type Rng } from '@zero1/core';
import { dealPairs } from './pairs.ts';

const LATIN = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const ARABIC = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'];
/** These never hold on to the letter that follows them, so all that changes is how they end a word. */
const LONELY = 'ادذرزو';

/** What comes at each level when nobody has chosen letters: first those that look nearly the same, at the end those that do not. */
const LATIN_LEVELS: Record<Difficulty, readonly string[]> = { 1: [...'CFJKMOPSTUVWXYZ'], 2: LATIN, 3: [...'ABDEFGHIJLMNQRT'] };
const ARABIC_LEVELS: Record<Difficulty, readonly string[]> = { 1: ARABIC.filter((letter) => !LONELY.includes(letter)), 2: ARABIC, 3: [...'بتثنيجحخعغفقكهمسشصض'] };

/** Letters that only their dots tell apart. */
const FAMILIES = ['بتثني', 'جحخ', 'سش', 'صض', 'طظ', 'عغ', 'فق'];

export const lettersOf = (lang: Lang) => (lang === 'ar' ? ARABIC : LATIN);
/** The letter that a picture shows, if it belongs to the alphabet of this language. */
export function letterOf({ kind, name }: Pick<Resource, 'kind' | 'name'>, lang: Lang): string | null {
  const sign = stripTashkeel(pickText(name, lang)).trim().toUpperCase();
  return kind === 'letter' && lettersOf(lang).includes(sign) ? sign : null;
}

/** Two letters that nobody could tell apart on the same table. */
function clash(difficulty: Difficulty) {
  return (one: string, other: string) => {
    // A big i and a small L are the same stroke.
    if ('IL'.includes(one) && 'IL'.includes(other)) return true;
    return difficulty === 1 && FAMILIES.some((family) => family.includes(one) && family.includes(other));
  };
}

/** The small letter, or the letter as it stands at the beginning, in the middle or at the end of a word. A long stroke shows where it holds on to the others. */
function formOf(letter: string, lang: Lang, difficulty: Difficulty, rng: Rng): string {
  if (lang !== 'ar') return letter.toLowerCase();
  if (LONELY.includes(letter)) return `ـ${letter}`;
  const forms = [`${letter}ـ`, `ـ${letter}ـ`, `ـ${letter}`];
  // The end of a word looks most like the letter alone, so the last level leaves it out.
  return difficulty === 1 ? forms[0]! : difficulty === 2 ? rng.pick(forms) : rng.pick(forms.slice(0, 2));
}

export interface LetterPair {
  letter: string;
  form: string;
}
interface Wishes {
  /** Letters that somebody has chosen. Fewer than two make no game, and then all letters play. */
  chosen: readonly string[];
  lang: Lang;
  difficulty: Difficulty;
  pairs: number;
  rounds: number;
  shuffle: boolean;
}

export function dealLetters(rng: Rng, { chosen, lang, difficulty, pairs, rounds, shuffle }: Wishes): LetterPair[][] {
  const usual = (lang === 'ar' ? ARABIC_LEVELS : LATIN_LEVELS)[difficulty];
  const letters = chosen.length > 1 ? chosen : usual;
  return dealPairs(rng, letters, { pairs, rounds, shuffle, clash: clash(difficulty) }).map((round) => round.map((letter) => ({ letter, form: formOf(letter, lang, difficulty, rng) })));
}
