// The texts of the app as the page shows them, and looking them up.
import { searchKey, type AdminItem, type LocalizedText } from '@zero1/core';
import type { Phrase } from '@zero1/i18n';
import { groupBy } from '../library/find.ts';
import { createLocator, type Place } from './places.ts';

export interface Text {
  id: string;
  /** The text itself, or all forms of one that depends on a number. */
  phrases: readonly Phrase[];
  place: Place;
}

/** All texts in the order of the page. The forms of one text stand together. */
export function textsOf(phrases: readonly Phrase[]): Text[] {
  const locate = createLocator(phrases.flatMap(({ id }) => (id.startsWith('engine.') ? [id.slice('engine.'.length)] : [])));
  return [...groupBy(phrases, ({ id, form }) => (form ? id.slice(0, -form.length - 1) : id))]
    .map(([id, forms]) => ({ id, phrases: forms, ...locate(id) }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ id, phrases, place }) => ({ id, phrases, place }));
}

const NOTHING: LocalizedText = {};
/** What stands in the place of a text of the app. What was put back is hidden, so that lists of changes still have a name for it. */
export const ownText = (item: AdminItem<'translation'> | undefined): LocalizedText => (item?.status === 'published' ? item.data.text : NOTHING);

export interface Search {
  words: string;
  /** The id of a place, or nothing for all of them. */
  place: string;
  onlyOwn: boolean;
}
export const EVERYTHING: Search = { words: '', place: '', onlyOwn: false };

const END = '\t';
const LINE = '\n';

/** Prepares the words of all texts once, so that typing stays quick. `ownOf` tells what stands in the place of a text right now. */
export function createFinder(texts: readonly Text[]) {
  // All in one go: it is each single call that takes time.
  const keys = searchKey(texts.map(({ phrases }) => END + phrases.flatMap(({ en, fr, ar }) => [en, fr, ar]).join(END) + END).join(LINE)).split(LINE).map((key) => END + key + END);
  return ({ words, place, onlyOwn }: Search, ownOf: (id: string) => LocalizedText): Text[] => {
    const phrase = searchKey(words).replace(/\s+/g, ' ');
    const wanted = phrase.split(' ').filter(Boolean);
    const exact: Text[] = [];
    const others: Text[] = [];
    texts.forEach((text, index) => {
      if (place && text.place.id !== place) return;
      const own = text.phrases.flatMap(({ id }) => Object.values(ownOf(id)));
      if (onlyOwn && own.length === 0) return;
      const key = own.length > 0 ? `${keys[index]}${searchKey(own.join(END))}${END}` : keys[index];
      if (!wanted.every((word) => key.includes(word))) return;
      // Somebody who types "Play" means the button that says so, not the hundred sentences about playing.
      (phrase && key.includes(END + phrase + END) ? exact : others).push(text);
    });
    return [...exact, ...others];
  };
}
