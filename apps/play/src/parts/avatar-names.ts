import { AVATAR_COLORS, type AvatarId } from '@zero1/art';
import { defineStrings, type Phrase } from '@zero1/i18n';

export const AVATAR_NAMES: Record<AvatarId, Phrase> = defineStrings('avatar', {
  fox: { en: 'Fox', fr: 'Renard', ar: 'ثَعْلَب' },
  cat: { en: 'Cat', fr: 'Chat', ar: 'قِطَّة' },
  bear: { en: 'Bear', fr: 'Ours', ar: 'دُبّ' },
  rabbit: { en: 'Rabbit', fr: 'Lapin', ar: 'أَرْنَب' },
  owl: { en: 'Owl', fr: 'Hibou', ar: 'بُومَة' },
  frog: { en: 'Frog', fr: 'Grenouille', ar: 'ضِفْدَع' },
  lion: { en: 'Lion', fr: 'Lion', ar: 'أَسَد' },
  penguin: { en: 'Penguin', fr: 'Manchot', ar: 'بِطْرِيق' },
  koala: { en: 'Koala', fr: 'Koala', ar: 'كُوَالَا' },
  dragon: { en: 'Dragon', fr: 'Dragon', ar: 'تِنِّين' },
  unicorn: { en: 'Unicorn', fr: 'Licorne', ar: 'يُونِيكُورْن' },
  octopus: { en: 'Octopus', fr: 'Pieuvre', ar: 'أُخْطُبُوط' },
});

const C = defineStrings('avatar.color', {
  blue: { en: 'Blue', fr: 'Bleu', ar: 'أَزْرَق' },
  turquoise: { en: 'Turquoise', fr: 'Turquoise', ar: 'فَيْرُوزِيّ' },
  yellow: { en: 'Yellow', fr: 'Jaune', ar: 'أَصْفَر' },
  coral: { en: 'Coral', fr: 'Corail', ar: 'مَرْجَانِيّ' },
  purple: { en: 'Purple', fr: 'Violet', ar: 'بَنَفْسَجِيّ' },
  green: { en: 'Green', fr: 'Vert', ar: 'أَخْضَر' },
  orange: { en: 'Orange', fr: 'Orange', ar: 'بُرْتُقَالِيّ' },
  pink: { en: 'Pink', fr: 'Rose', ar: 'زَهْرِيّ' },
});
/** In the order of the art package. */
export const COLOR_NAMES: Record<(typeof AVATAR_COLORS)[number], Phrase> = {
  '#2563EB': C.blue,
  '#14B8A6': C.turquoise,
  '#FBBF24': C.yellow,
  '#FF6B6B': C.coral,
  '#8B5CF6': C.purple,
  '#5CC45A': C.green,
  '#FF9640': C.orange,
  '#FF8FBC': C.pink,
};
