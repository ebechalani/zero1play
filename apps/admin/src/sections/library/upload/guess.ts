// What the name of a file says about its content. Everything here is a guess: it fills in a
// field that a person sees and can change, and it is never the last word.
import { LANGS, searchKey, type Category, type Lang, type LocalizedText, type Resource, type ResourceKind } from '@zero1/core';

interface FileGuess {
  /** What it seems to show or say, such as "red apple". Empty for names like IMG_2034. */
  words: string;
  /** Only when the name says so: `cow_fr`, or a word in Arabic letters. */
  lang: Lang | null;
  /** From names like `bg-farm` and `flag-lebanon`. */
  kind: ResourceKind | null;
  /** A noise that the thing makes, and not its name spoken by somebody. */
  isNoise: boolean;
}

const LANGUAGES: Record<string, Lang> = {
  en: 'en', eng: 'en', english: 'en', anglais: 'en', انجليزي: 'en', انكليزي: 'en',
  fr: 'fr', fra: 'fr', fre: 'fr', french: 'fr', francais: 'fr', فرنسي: 'fr',
  ar: 'ar', ara: 'ar', arabic: 'ar', arabe: 'ar', عربي: 'ar', عربيه: 'ar',
};
const KINDS: Record<string, ResourceKind> = {
  bg: 'background', background: 'background', backdrop: 'background', fond: 'background', decor: 'background', خلفيه: 'background',
  letter: 'letter', lettre: 'letter', حرف: 'letter',
  number: 'number', nombre: 'number', chiffre: 'number', رقم: 'number',
  shape: 'shape', forme: 'shape', شكل: 'shape',
  flag: 'flag', drapeau: 'flag', علم: 'flag',
};
const NOISES = new Set(['sound', 'noise', 'sfx', 'fx', 'bruit', 'son', 'صوت']);
/** Words that say what kind of file it is, not what is in it. */
const EMPTY_WORDS = new Set([
  'img', 'image', 'images', 'pic', 'picture', 'photo', 'dsc', 'dscn', 'pxl', 'screenshot', 'scan', 'icon', 'icone', 'vector', 'illustration', 'clipart',
  'copy', 'copie', 'final', 'untitled', 'transparent', 'png', 'svg', 'jpg', 'jpeg', 'webp', 'gif', 'mp3', 'wav', 'audio', 'voice', 'voix', 'recording',
  'enregistrement', 'whatsapp', 'صوره', 'نسخه', 'تسجيل',
]);
const isNumber = (word: string) => /^(\d+(x\d*)?|\d+(px|dpi|k)|v\d+)$/i.test(word);

/** "cow_01.png" is a cow, "vache-fr.wav" is French, "RedApple@2x.webp" is a red apple. */
export function readFileName(file: string): FileGuess {
  const base = decoded(file.replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]{1,5}$/i, '')).normalize('NFC');
  let words = base
    .replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{L})(\d+)$/u, '$1 $2')
    .split(/[\s_\-–—.,+&()[\]{}@#~=;:!]+/)
    .filter(Boolean);
  const keyOf = (word: string | undefined) => searchKey(word ?? '');

  const isNoise = words.length > 1 && words.some((word) => NOISES.has(keyOf(word)));
  words = words.filter((word) => !EMPTY_WORDS.has(keyOf(word)) && !(isNoise && NOISES.has(keyOf(word))));
  // Numbers at the ends count files. In the middle, as in "apollo 11 rocket", they belong to the name.
  const trim = () => {
    while (words.length > 0 && isNumber(words[0])) words.shift();
    while (words.length > 0 && isNumber(words.at(-1)!)) words.pop();
  };

  // A number is the name of a number.
  const kind = words.length > 1 ? (KINDS[keyOf(words[0])] ?? null) : null;
  if (kind) words.shift();
  if (kind !== 'number') trim();

  let lang: Lang | null = null;
  // "en" in the middle is a French word: "chat en boule".
  for (const end of [-1, 0]) {
    const marked: Lang | undefined = lang === null && words.length > 1 ? LANGUAGES[keyOf(words.at(end))] : undefined;
    if (!marked) continue;
    lang = marked;
    words.splice(end, 1);
    if (kind !== 'number') trim();
  }
  const text = words.join(' ').toLowerCase();
  return { words: text, lang: lang ?? scriptOf(text), kind, isNoise };
}

function decoded(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

const scriptOf = (text: string): Lang | null => (/[\u0600-\u06ff]/.test(text) ? 'ar' : /[àâçéèêëîïôûùœ]/i.test(text) ? 'fr' : null);

/** "the cow", "une vache" and "البقرة" are looked up without their article. */
function nameKey(text: string): string {
  return searchKey(text)
    .replace(/^(the|an?|les?|la|une?|des) (?=.)/, '')
    .replace(/^l'(?=..)/, '')
    .replace(/^ال(?=...)/, '');
}

interface NameMatch {
  resource: Resource;
  /** The language in which it has this name. */
  lang: Lang;
}

/** Finds the things that have a certain name, in any language. */
export function nameFinder(resources: readonly Resource[]) {
  const byName = new Map<string, NameMatch[]>();
  const add = (name: string, match: NameMatch) => {
    const key = nameKey(name);
    if (key) byName.set(key, [...(byName.get(key) ?? []), match]);
  };
  for (const resource of resources) {
    for (const text of [resource.name, resource.plural]) for (const [lang, name] of Object.entries(text ?? {})) add(name, { resource, lang: lang as Lang });
  }
  return {
    /** Best is a thing that has this name in this language, then the one `prefer` likes, such as those that were added just now. */
    find(words: string, lang: Lang | null, prefer?: (resource: Resource) => boolean): NameMatch | undefined {
      const worth = (match: NameMatch) => (prefer?.(match.resource) ? 2 : 0) + (match.lang === lang ? 1 : 0);
      return (byName.get(nameKey(words)) ?? []).reduce<NameMatch | undefined>((best, match) => (!best || worth(match) > worth(best) ? match : best), undefined);
    },
    /** The language that knows most of these words: "green pear" is English, whoever drops it. Without a clear answer it is the `usual` one. */
    languageOf(words: string, usual: Lang): Lang {
      const score = { en: 0, fr: 0, ar: 0, [usual]: 0.5 };
      for (const word of words.split(' ')) for (const lang of new Set((byName.get(nameKey(word)) ?? []).map((match) => match.lang))) score[lang]++;
      return LANGS.reduce((best, lang) => (score[lang] > score[best] ? lang : best));
    },
  };
}
export type NameFinder = ReturnType<typeof nameFinder>;

interface ThingGuess {
  name: LocalizedText;
  kind: ResourceKind;
  category: string | null;
  subcategory: string | null;
}

/**
 * What a new picture probably is. Another cow is called like the cow that the library
 * has already, in all languages, and lies on the same shelf. The folder says the rest.
 */
export function guessThing(file: { name: string; folder: string }, writtenIn: Lang, names: NameFinder, categories: readonly Category[], usualKind: (category: string) => ResourceKind): ThingGuess {
  const { words, lang: marked, kind } = readFileName(file.name);
  const lang = marked ?? names.languageOf(words, writtenIn);
  const twin = words ? names.find(words, lang, (resource) => !kind || resource.kind === kind)?.resource : undefined;
  const like = twin && (!kind || twin.kind === kind) ? twin : undefined;
  // A red kite lies where the kite lies, but it has another name.
  const near = like ?? (kind ? undefined : kinOf(words, lang, names));
  const shelf = shelfOf(file.folder, categories) ?? { category: near?.category ?? null, subcategory: near?.subcategory ?? null };
  return {
    name: like ? { ...like.name } : words ? { [lang]: words } : {},
    kind: kind ?? near?.kind ?? (shelf.category ? usualKind(shelf.category) : 'object'),
    ...shelf,
  };
}

/** The thing behind the most important word: the last one in "big elephant", the first one in "voiture orange". */
function kinOf(words: string, lang: Lang, names: NameFinder): Resource | undefined {
  const all = words.split(' ');
  if (all.length < 2) return undefined;
  const ends = [all.at(-1)!, all[0]];
  for (const word of lang === 'en' ? ends : ends.reverse()) {
    const found = names.find(word, lang);
    if (found) return found.resource;
  }
  return undefined;
}

/** The category that a folder is named after: "Animals", "02_animaux de la ferme". */
function shelfOf(folder: string, categories: readonly Category[]): { category: string; subcategory: string | null } | null {
  const { words } = readFileName(folder.split('/').filter(Boolean).at(-1) ?? '');
  if (!words) return null;
  const isCalled = ({ id, name }: { id: string; name: LocalizedText }) => [id.replaceAll('-', ' '), ...Object.values(name)].some((text) => nameKey(text) === nameKey(words));
  for (const { id, name, subcategories } of categories) {
    if (isCalled({ id, name })) return { category: id, subcategory: null };
    const smaller = subcategories.find(isCalled);
    if (smaller) return { category: id, subcategory: smaller.id };
  }
  return null;
}
