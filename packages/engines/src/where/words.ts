// Puts names and places together so that every sentence is right in every language, whatever the
// name is. Names in the library come alone: "cat", "oiseau", "قِطَّة".
import type { Lang, LocalizedText, Resource } from '@zero1/core';
import type { Locale } from '@zero1/i18n';
import { placeOf, type PlaceId, type World } from './places.ts';
import { FIRST_OF_TWO, MARK_NAMES, PLACES, S } from './strings.ts';

/** `t` for reading, `spoken` for the voice, which needs all vowel marks. */
type Say = Locale['t'];
type PlaceKey = keyof typeof PLACES;
type MarkKey = keyof typeof FIRST_OF_TWO;

/** A place in words, such as "under the table" or "on the chair, on the robot’s left". */
export function wordsFor(world: World, id: PlaceId, say: Say): string {
  const { at, mark, side } = placeOf(id);
  if (at === 'between') {
    const [a, b] = world.marks as MarkKey[];
    return say(S.between, { a: say(FIRST_OF_TWO[a]), b: say(MARK_NAMES[b]) });
  }
  const owner = mark === undefined ? world.person!.id : world.marks[mark];
  const place = say(PLACES[`${owner}-${at}` as PlaceKey]);
  return side ? say(S.both, { a: place, b: say(PLACES[`${world.person!.id}-${side}` as PlaceKey]) }) : place;
}

/** - `the`: one of many, needs an article  - `many`: always plural, such as scissors  - `called`: a name  - `plain`: nobody knows */
export type NameKind = 'the' | 'many' | 'called' | 'plain';

const SUN = 'تثدذرزسشصضطظلن';
const SHADDA = '\u0651';
const MARKS = /[\u064B-\u0652\u0670]/;
const TANWIN = /[\u064B-\u064D]$/;

/** "قِطَّة" becomes "الْقِطَّة", "شَمْس" becomes "الشَّمْس". Null for everything that is not one simple word with vowel marks. */
export function theArabic(name: string): string | null {
  const word = name.trim().replace(TANWIN, '');
  if (!/^[\u0621-\u0652\u0670]+$/.test(word) || !MARKS.test(word) || /^[اٱ]/.test(word)) return null;
  // The first letter is doubled. Its vowel is written before the sign for that, as everywhere in the app.
  return SUN.includes(word[0]) ? `ال${word.replace(/^.[\u064E-\u0650]?/, `$&${SHADDA}`)}` : `الْ${word}`;
}
/** The same word as something that is put somewhere: "نَضَعُ الْقِطَّةَ". Long vowels at the end never change. */
export function objectArabic(name: string): string | null {
  const word = theArabic(name);
  if (!word) return null;
  return isVoweled(word) ? word : `${word}\u064E`;
}
const isVoweled = (word: string) => (/[اىوي]$/.test(word) && !/\u0652[وي]$/.test(word)) || /[\u064E-\u0650\u0652]$/.test(word);

/**
 * Two words that belong together, such as "قَلَمُ رَصَاص": the second one takes the article, and the first one has the
 * ending of its place in the sentence. Names stay as they are. Null for everything else.
 */
function pairArabic(name: string, isObject: boolean): string | null {
  const [, first, second] = /^(\S+)\u064F (\S+)$/.exec(name.trim()) ?? [];
  const owner = second && !NAMES.includes(second) ? theArabic(second) : null;
  if (!owner) return null;
  return isObject ? `${first}\u064E ${isVoweled(owner) ? owner : `${owner}\u0650`}` : `${first}\u064F ${owner}`;
}
/** The rainbow of Quzah, the tower of Eiffel, and the sign "stop!". */
const NAMES = ['قُزَح', 'إِيفِل', 'قِفْ'];

/** "الْقِطَّة" or "قَلَمُ الرَّصَاص": what is asked for. Null when nobody can be sure. */
export const definiteArabic = (name: string) => theArabic(name) ?? pairArabic(name, false);
/** "الْقِطَّةَ" or "قَلَمَ الرَّصَاصِ": what is put somewhere. */
export const definiteObject = (name: string) => objectArabic(name) ?? pairArabic(name, true);

/** How a name fits into a sentence. Only things that are counted have a plural in the library. */
export function kindOf({ kind, name, plural }: Pick<Resource, 'kind' | 'name' | 'plural'>, lang: Lang): NameKind {
  if (!plural?.[lang]) return kind === 'character' ? 'called' : 'plain';
  if (lang === 'ar') return definiteArabic(name.ar ?? '') ? 'the' : 'plain';
  // "Sheep" are also called "sheep", and "ours" in French "ours". Only what never changes in both languages is always plural.
  const isSame = (one: 'en' | 'fr') => name[one] === plural[one];
  return isSame('en') && isSame('fr') ? 'many' : 'the';
}

const QUESTIONS = { the: S.askThe, many: S.askMany, called: S.askCalled, plain: S.askPlain };
const WISHES = { the: S.putThe, many: S.putMany, called: S.putCalled, plain: S.putPlain };

const nameIn = (resource: Resource, kind: NameKind, lang: Lang, change: (name: string) => string | null): LocalizedText =>
  lang === 'ar' && kind === 'the' ? { ar: change(resource.name.ar!)! } : resource.name;

/** "Where is the cat?" */
export function questionFor(resource: Resource, lang: Lang, say: Say): string {
  const kind = kindOf(resource, lang);
  return say(QUESTIONS[kind], { name: say(nameIn(resource, kind, lang, definiteArabic)) });
}

/** "Put the cat under the table." */
export function wishFor(resource: Resource, world: World, place: PlaceId, lang: Lang, say: Say): string {
  const kind = kindOf(resource, lang);
  return say(WISHES[kind], { name: say(nameIn(resource, kind, lang, definiteObject)), place: wordsFor(world, place, say) });
}
