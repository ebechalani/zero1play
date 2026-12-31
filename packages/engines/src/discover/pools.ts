// What there is to discover, as far as planning needs to know it. The words, drawings and tunes
// are in files that only the stage loads.
import type { LocalizedText } from '@zero1/core';
import { text } from '../kit/pictures.ts';

export const TOPICS = ['pictures', 'planets', 'music', 'colours', 'words'] as const;
export type Topic = (typeof TOPICS)[number];

/** From the Sun outwards. */
export const PLANETS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] as const;
/** The most famous ones first: a short visit begins with them. */
export const SKY = ['sun', 'earth', 'jupiter', 'saturn', 'mars', 'venus', 'mercury', 'neptune', 'uranus', 'moon', 'pluto'] as const;
export type SkyId = (typeof SKY)[number];
export const isPlanet = (id: string) => (PLANETS as readonly string[]).includes(id);
/** Its place, counted from the Sun. Mars is the fourth one, also where only a part of the row is asked for. */
export const rankOf = (id: string) => (PLANETS as readonly string[]).indexOf(id) + 1;

interface InstrumentFacts {
  /** Instruments that sound alike. They are never offered together when one of them is heard. */
  voice: string;
  /** Countries that share their music. They are never offered together when we ask where something comes from. */
  area: string;
}
/** The best known ones first. */
export const INSTRUMENTS = {
  violin: { voice: 'bow', area: 'italy' },
  djembe: { voice: 'drum', area: 'mali' },
  oud: { voice: 'lute', area: 'orient' },
  'pan-flute': { voice: 'flute', area: 'andes' },
  bagpipes: { voice: 'bag', area: 'scotland' },
  'steel-drum': { voice: 'steel', area: 'trinidad' },
  didgeridoo: { voice: 'horn', area: 'australia' },
  sitar: { voice: 'harp', area: 'india' },
  taiko: { voice: 'drum', area: 'japan' },
  darbuka: { voice: 'drum', area: 'orient' },
  mbira: { voice: 'tongues', area: 'zimbabwe' },
  banjo: { voice: 'pick', area: 'america' },
  guzheng: { voice: 'harp', area: 'china' },
  nay: { voice: 'flute', area: 'orient' },
  qanun: { voice: 'zither', area: 'orient' },
  balalaika: { voice: 'pick', area: 'russia' },
} satisfies Record<string, InstrumentFacts>;
export type InstrumentId = keyof typeof INSTRUMENTS;
export const INSTRUMENT_IDS = Object.keys(INSTRUMENTS) as InstrumentId[];

/** Colours with names that children seldom hear. The first ones are the easiest to tell apart. */
export const COLOURS = {
  turquoise: '#2CC9C0',
  coral: '#FF7A5C',
  lavender: '#B9A2F2',
  olive: '#858B2B',
  indigo: '#3B2E9E',
  mustard: '#E3AE1B',
  crimson: '#C8183C',
  ivory: '#FBF0D2',
  emerald: '#0E9B5F',
  fuchsia: '#E0399F',
  ochre: '#C06F26',
  khaki: '#A99A73',
  mint: '#A9EBC4',
  burgundy: '#6E1B38',
} as const;
export type ColourId = keyof typeof COLOURS;
export const COLOUR_IDS = Object.keys(COLOURS) as ColourId[];

/** What animals say, for those without a recording. */
export const CALLS: Record<string, LocalizedText> = {
  cow: text('Moo!', 'Meuh !', 'مُوو!'),
  sheep: text('Baa!', 'Bêê !', 'بَاااع!'),
  goat: text('Maa!', 'Mêê !', 'مَاااع!'),
  horse: text('Neigh!', 'Hiii !', 'هِيهِيهِي!'),
  donkey: text('Hee-haw!', 'Hi-han !', 'هِي هَا!'),
  hen: text('Cluck, cluck!', 'Cot, cot, cot !', 'قَاقْ قَاقْ!'),
  chick: text('Cheep, cheep!', 'Piou, piou !', 'صُو صُو!'),
  duck: text('Quack, quack!', 'Coin, coin !', 'وَاكْ وَاكْ!'),
  dog: text('Woof, woof!', 'Ouaf, ouaf !', 'هَاوْ هَاوْ!'),
  cat: text('Meow!', 'Miaou !', 'مِيَاوْ!'),
  bee: text('Buzz!', 'Bzzz !', 'زُزُزُزْ!'),
  frog: text('Ribbit, ribbit!', 'Coâ, coâ !', 'نَقّ نَقّ!'),
  owl: text('Hoo, hoo!', 'Hou, hou !', 'هُو هُو!'),
  lion: text('Roar!', 'Roaaar !', 'رَاااار!'),
  tiger: text('Grrr!', 'Grrr !', 'غِرِرْ!'),
  bear: text('Grrr!', 'Grrr !', 'غِرِرْ!'),
  elephant: text('Toot, toot!', 'Tuut, tuut !', 'تُوت تُوت!'),
  monkey: text('Ooh, ooh, ah, ah!', 'Ouh, ouh, ah, ah !', 'أُو أُو آ آ!'),
  snake: text('Hiss!', 'Ssss !', 'سِسِسْ!'),
};
/** Animals that sound much the same. Only one of them stands there when we ask who says something. */
const ALIKE: string[][] = [['sheep', 'goat'], ['lion', 'tiger', 'bear']];
export const soundAlike = (one: string, other: string) => one === other || ALIKE.some((group) => group.includes(one) && group.includes(other));

/** Facts of the library that we have words for, as statements and as questions. */
export const TOLD = ['habitat', 'legs', 'covering', 'movement', 'food-group', 'taste', 'travels', 'wheels', 'color'] as const;
export type FactId = (typeof TOLD)[number];
