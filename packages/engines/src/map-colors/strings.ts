import { defineStrings, type Phrase } from '@zero1/i18n';
import type { PaintName } from './paints.ts';

export const S = defineStrings('map-colors', {
  island: { en: 'The island', fr: 'L’île', ar: 'اَلْجَزِيرَة' },
  lamps: { en: 'The lamps', fr: 'Les lampes', ar: 'اَلْمَصَابِيح' },
  region: { en: 'Region {n}: {colour}. Beside: {others}', fr: 'Région {n} : {colour}. À côté : {others}', ar: 'اَلْمِنْطَقَةُ {n}: {colour}. بِجَانِبِهَا: {others}' },
  lamp: { en: 'Lamp {n}: {colour}. On a rope with: {others}', fr: 'Lampe {n} : {colour}. Reliée à : {others}', ar: 'اَلْمِصْبَاحُ {n}: {colour}. مَرْبُوطٌ مَعَ: {others}' },
  empty: { en: 'no colour yet', fr: 'pas encore de couleur', ar: 'بِلَا لَوْن' },
  colours: { en: 'The colours', fr: 'Les couleurs', ar: 'اَلْأَلْوَان' },
  sponge: { en: 'Sponge', fr: 'Éponge', ar: 'إِسْفَنْجَة' },
  same: { en: 'Two neighbours have the same colour: {a} and {b}', fr: 'Deux voisines ont la même couleur : {a} et {b}', ar: 'جَارَانِ لَهُمَا اللَّوْنُ نَفْسُهُ: {a} وَ{b}' },
  /** On paper. */
  mapOnPaper: {
    en: 'Colour the whole island. Neighbours need different colours. The crayons show how many colours you may use.',
    fr: 'Colorie toute l’île. Deux régions voisines ont des couleurs différentes. Les crayons montrent combien de couleurs tu peux prendre.',
    ar: 'نُلَوِّنُ الْجَزِيرَةَ كُلَّهَا، وَلِكُلِّ جَارَيْنِ لَوْنَانِ مُخْتَلِفَان. نَسْتَعْمِلُ أَلْوَانًا بِعَدَدِ الْأَقْلَامِ الْمَرْسُومَةِ أَوْ أَقَلّ.',
  },
  netOnPaper: {
    en: 'Colour all lamps. Two lamps on one rope need different colours. The crayons show how many colours you may use.',
    fr: 'Colorie toutes les lampes. Deux lampes reliées ont des couleurs différentes. Les crayons montrent combien de couleurs tu peux prendre.',
    ar: 'نُلَوِّنُ كُلَّ الْمَصَابِيح، وَلِكُلِّ مِصْبَاحَيْنِ عَلَى حَبْلٍ وَاحِدٍ لَوْنَانِ مُخْتَلِفَان. نَسْتَعْمِلُ أَلْوَانًا بِعَدَدِ الْأَقْلَامِ الْمَرْسُومَةِ أَوْ أَقَلّ.',
  },
});

export const COLOUR_NAMES: Record<PaintName, Phrase> = defineStrings('map-colors-paints', {
  coral: { en: 'red', fr: 'rouge', ar: 'أَحْمَر' },
  yellow: { en: 'yellow', fr: 'jaune', ar: 'أَصْفَر' },
  leaf: { en: 'green', fr: 'vert', ar: 'أَخْضَر' },
  blue: { en: 'blue', fr: 'bleu', ar: 'أَزْرَق' },
  purple: { en: 'purple', fr: 'violet', ar: 'بَنَفْسَجِيّ' },
});
