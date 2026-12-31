// What is known about pictures of the library, and which facts are clear enough for a riddle.
import type { Resource } from '@zero1/core';

/** A fact of the catalogue, or the shelf of the library that a picture lies on. In the order of the studio. */
export const FACTS = ['category', 'color', 'habitat', 'movement', 'covering', 'legs', 'life', 'food-group', 'taste', 'travels', 'wheels', 'room', 'season', 'living', 'made', 'power', 'sides'] as const;

/** Everything that is known about one picture. What nobody is sure about is missing. */
export type Known = Readonly<Record<string, string | undefined>>;

export const factsOf = ({ category, subcategory, attributes }: Resource): Known => ({ ...attributes, category, subcategory: subcategory ?? undefined });

/** Shelves whose things obviously have something in common. "At home" and "Daily life" hold a bit of everything. */
const KINDS = ['animals', 'fruits', 'vegetables', 'transport', 'music', 'clothes', 'shapes', 'numbers', 'letters', 'flags', 'body', 'feelings'];
/** Strangers may come from these as well. */
const PLAIN = [...KINDS, 'food', 'home', 'school', 'technology'];

/** Nearly everything can be outdoors, and a snail has bare skin as well. */
const VAGUE = ['room:outdoors', 'covering:skin'];

/** Whether things with this value make a group that everybody can name. */
export const isClear = (fact: string, value: string) => (fact === 'category' ? KINDS.includes(value) : !VAGUE.includes(`${fact}:${value}`));

/** Pairs that somebody could take for the same: a dog lives on many a farm, and red and green look alike to some eyes. */
const CLOSE: Record<string, string[]> = {
  category: ['food fruits', 'food vegetables', 'fruits vegetables', 'music school', 'music technology', 'body feelings', 'clothes home', 'clothes school'],
  color: [
    'red orange', 'red pink', 'red brown', 'red green', 'orange yellow', 'orange brown', 'orange pink', 'pink purple', 'purple blue',
    'white grey', 'white yellow', 'grey black', 'black blue', 'black brown', 'green brown',
  ],
  habitat: ['farm home', 'farm garden', 'home garden', 'garden forest', 'jungle forest', 'jungle savanna', 'sea polar', 'savanna desert'],
  movement: ['walk hop'],
  covering: ['scales shell', 'skin shell'],
  travels: ['air space'],
};

/** Whether a stranger with this value really is one. */
export const isOther = (fact: string, value: string, other: string | undefined) =>
  other !== undefined &&
  other !== value &&
  !(CLOSE[fact] ?? []).some((pair) => pair === `${value} ${other}` || pair === `${other} ${value}`) &&
  (fact !== 'category' || PLAIN.includes(other));
