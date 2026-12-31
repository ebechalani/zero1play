// The colours of the paint box. Only ids and names: this part is loaded with the logic.
import { defineStrings } from '@zero1/i18n';

export const COLOR_IDS = ['red', 'orange', 'yellow', 'green', 'sky', 'blue', 'purple', 'pink', 'sand', 'brown', 'black', 'white'] as const;
export type ColorId = (typeof COLOR_IDS)[number];

/** Which colours come into a small box first. */
const FIRST: ColorId[] = ['red', 'yellow', 'blue', 'green', 'orange', 'pink', 'purple', 'brown', 'sky', 'black', 'white', 'sand'];

/** A box with this many colours, in the order of the rainbow. */
export function colorsFor(count: number): ColorId[] {
  const chosen = new Set(FIRST.slice(0, count));
  return COLOR_IDS.filter((id) => chosen.has(id));
}

export const COLOR_NAMES = defineStrings('paint.colors', {
  red: { en: 'Red', fr: 'Rouge', ar: 'أَحْمَر' },
  orange: { en: 'Orange', fr: 'Orange', ar: 'بُرْتُقَالِيّ' },
  yellow: { en: 'Yellow', fr: 'Jaune', ar: 'أَصْفَر' },
  green: { en: 'Green', fr: 'Vert', ar: 'أَخْضَر' },
  sky: { en: 'Light blue', fr: 'Bleu clair', ar: 'أَزْرَقُ فَاتِح' },
  blue: { en: 'Blue', fr: 'Bleu', ar: 'أَزْرَق' },
  purple: { en: 'Purple', fr: 'Violet', ar: 'بَنَفْسَجِيّ' },
  pink: { en: 'Pink', fr: 'Rose', ar: 'زَهْرِيّ' },
  sand: { en: 'Peach', fr: 'Pêche', ar: 'خَوْخِيّ' },
  brown: { en: 'Brown', fr: 'Marron', ar: 'بُنِّيّ' },
  black: { en: 'Black', fr: 'Noir', ar: 'أَسْوَد' },
  white: { en: 'White', fr: 'Blanc', ar: 'أَبْيَض' },
});
