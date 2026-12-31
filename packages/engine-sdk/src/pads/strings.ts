import { defineStrings } from '@zero1/i18n';

/** Names of the keys that show a sign instead of a letter. They are only heard. */
export const P = defineStrings('pads', {
  keyboard: { en: 'Keyboard', fr: 'Clavier', ar: 'لَوْحَةُ الْمَفَاتِيح' },
  numbers: { en: 'Numbers', fr: 'Chiffres', ar: 'الْأَرْقَام' },
  space: { en: 'Space', fr: 'Espace', ar: 'مَسَافَة' },
  delete: { en: 'Delete', fr: 'Effacer', ar: 'مَحْو' },
  enter: { en: 'New line', fr: 'Nouvelle ligne', ar: 'سَطْرٌ جَدِيد' },
  ok: { en: 'OK', fr: 'OK', ar: 'مُوَافِق' },
  case: { en: 'Capital letters', fr: 'Majuscules', ar: 'حُرُوفٌ كَبِيرَة' },
  fold: { en: 'Put the keyboard away', fr: 'Ranger le clavier', ar: 'إِخْفَاءُ لَوْحَةِ الْمَفَاتِيح' },
  unfold: { en: 'Show the keyboard', fr: 'Afficher le clavier', ar: 'إِظْهَارُ لَوْحَةِ الْمَفَاتِيح' },
  comma: { en: 'Comma', fr: 'Virgule', ar: 'فَاصِلَة' },
  minus: { en: 'Minus', fr: 'Moins', ar: 'نَاقِص' },
});
