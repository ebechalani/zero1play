// Names on labels and in sentences, in the language of the child.
import type { Lang, Resource } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { GUEST, type AnimalRound, type LandRound } from './logic.ts';
import { CAPITALS, CONTINENT_NAMES, COUNTRY_NAMES, GOVERNORATE_NAMES, GUEST_NAMES, HABITAT_NAMES, TALE_NUMBERS, withoutArticle, WONDER_NAMES, WONDER_TALES } from './names.ts';
import { S } from './strings.ts';

type Names = Record<string, { id: string; en: string; fr: string; ar: string } | undefined>;

/** What a place on this map is called. */
export const nameIn = (map: string, id: string, capitals = false) =>
  ((map === 'continents' ? CONTINENT_NAMES : map === 'lebanon' ? (capitals ? CAPITALS : GOVERNORATE_NAMES) : COUNTRY_NAMES) as Names)[id];

/** Où est le Liban ? Où sont les États-Unis ? */
const isMany = (name: string, lang: Lang) => lang === 'fr' && name.startsWith('les ');

export function useWords() {
  const { t, spoken, n, lang } = useLocale();
  const label = (name: Parameters<typeof t>[0]) => withoutArticle(t(name));
  return {
    t, spoken, lang, label,
    place: (map: LandRound['map'] | 'world', id: string, capitals = false) => label(nameIn(map, id, capitals)),
    home: (by: AnimalRound['by'], id: string) => label(by === 'habitat' ? HABITAT_NAMES[id as keyof typeof HABITAT_NAMES] : nameIn('continents', id)),
    wonder: (id: string) => label(WONDER_NAMES[id as keyof typeof WONDER_NAMES]),
    animal: (id: string, resource: (id: string) => Resource | undefined) => (id.startsWith(GUEST) ? GUEST_NAMES[id.slice(GUEST.length) as keyof typeof GUEST_NAMES] : resource(id)?.name),
    /** "Where is Lebanon?", for the eye or for the ear. */
    question: (map: string, id: string, capitals: boolean, read: typeof t) => {
      const name = read(nameIn(map, id, capitals));
      return read(isMany(name, lang) ? S.whereMany : S.where, { name });
    },
    /** A name inside a sentence, for the ear. */
    inSentence: (map: string, id: string, capitals = false) => spoken(nameIn(map, id, capitals)),
    homeInSentence: (by: AnimalRound['by'], id: string) => spoken(by === 'habitat' ? HABITAT_NAMES[id as keyof typeof HABITAT_NAMES] : nameIn('continents', id)),
    tale: (id: keyof typeof WONDER_TALES, read: typeof t) => read(WONDER_TALES[id], { metres: n(TALE_NUMBERS.metres), floors: n(TALE_NUMBERS.floors) }),
  };
}
