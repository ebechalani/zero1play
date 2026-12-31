// What there is to join: how many dots every picture has, and its name. The drawings are in
// `pictures/`, so that planning a game stays small.
import type { LocalizedText } from '@zero1/core';
import { text } from '../kit/pictures.ts';

export const LIST = {
  star: { dots: 5, name: text('star', 'étoile', 'نَجْمَة') },
  house: { dots: 5, name: text('house', 'maison', 'بَيْت') },
  heart: { dots: 6, name: text('heart', 'cœur', 'قَلْب') },
  kite: { dots: 6, name: text('kite', 'cerf-volant', 'طَائِرَةٌ وَرَقِيَّة') },
  'ice-cream': { dots: 6, name: text('ice cream', 'glace', 'بُوظَة') },
  moon: { dots: 7, name: text('moon', 'lune', 'قَمَر') },
  boat: { dots: 7, name: text('boat', 'bateau', 'قَارِب') },
  apple: { dots: 8, name: text('apple', 'pomme', 'تُفَّاحَة') },
  umbrella: { dots: 8, name: text('umbrella', 'parapluie', 'مِظَلَّة') },
  zero: { dots: 8, name: text('Zero', 'Zéro', 'زِيرُو') },
  mushroom: { dots: 9, name: text('mushroom', 'champignon', 'فُطْر') },
  fish: { dots: 9, name: text('fish', 'poisson', 'سَمَكَة') },
  tree: { dots: 11, name: text('tree', 'arbre', 'شَجَرَة') },
  whale: { dots: 12, name: text('whale', 'baleine', 'حُوت') },
  crown: { dots: 12, name: text('crown', 'couronne', 'تَاج') },
  cat: { dots: 12, name: text('cat', 'chat', 'قِطَّة') },
  rocket: { dots: 13, name: text('rocket', 'fusée', 'صَارُوخ') },
  car: { dots: 14, name: text('car', 'voiture', 'سَيَّارَة') },
  duck: { dots: 14, name: text('duck', 'canard', 'بَطَّة') },
  snail: { dots: 14, name: text('snail', 'escargot', 'حَلَزُون') },
  one: { dots: 14, name: text('One', 'One', 'وَنْ') },
  penguin: { dots: 14, name: text('penguin', 'manchot', 'بِطْرِيق') },
  flower: { dots: 14, name: text('flower', 'fleur', 'زَهْرَة') },
  cedar: { dots: 15, name: text('cedar', 'cèdre', 'أَرْزَة') },
  sun: { dots: 16, name: text('sun', 'soleil', 'شَمْس') },
  butterfly: { dots: 18, name: text('butterfly', 'papillon', 'فَرَاشَة') },
  snowman: { dots: 19, name: text('snowman', 'bonhomme de neige', 'رَجُلُ ثَلْج') },
  lighthouse: { dots: 19, name: text('lighthouse', 'phare', 'مَنَارَة') },
  rabbit: { dots: 19, name: text('rabbit', 'lapin', 'أَرْنَب') },
  airplane: { dots: 20, name: text('airplane', 'avion', 'طَائِرَة') },
  train: { dots: 20, name: text('train', 'train', 'قِطَار') },
  turtle: { dots: 20, name: text('turtle', 'tortue', 'سُلَحْفَاة') },
  octopus: { dots: 21, name: text('octopus', 'pieuvre', 'أُخْطُبُوط') },
  elephant: { dots: 21, name: text('elephant', 'éléphant', 'فِيل') },
  cactus: { dots: 21, name: text('cactus', 'cactus', 'صَبَّار') },
  robot: { dots: 22, name: text('robot', 'robot', 'رُوبُوت') },
  dinosaur: { dots: 26, name: text('dinosaur', 'dinosaure', 'دِينَاصُور') },
  castle: { dots: 26, name: text('castle', 'château', 'قَلْعَة') },
} satisfies Record<string, { dots: number; name: LocalizedText }>;

export type PictureId = keyof typeof LIST;
export const PICTURE_IDS = Object.keys(LIST) as [PictureId, ...PictureId[]];
