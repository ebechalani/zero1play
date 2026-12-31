import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('columns', {
  answer: { en: 'Answer, {place}', fr: 'Résultat, {place}', ar: 'النَّاتِج، {place}' },
  note: { en: 'Little note, {place}', fr: 'Petite note, {place}', ar: 'مُلَاحَظَةٌ صَغِيرَة، {place}' },
  blocks: { en: 'Blocks, {place}: {count}', fr: 'Cubes, {place} : {count}', ar: 'مُكَعَّبَات، {place}: {count}' },
  empty: { en: 'empty', fr: 'vide', ar: 'فَارِغ' },
  plus: { en: 'plus', fr: 'plus', ar: 'زَائِد' },
  minus: { en: 'minus', fr: 'moins', ar: 'نَاقِص' },
  times: { en: 'times', fr: 'fois', ar: 'ضَرْب' },
  equals: { en: 'equals', fr: 'égale', ar: 'يُسَاوِي' },
});

/** The names of the places, from the ones. */
export const PLACES = [
  { en: 'ones', fr: 'unités', ar: 'الْآحَاد' },
  { en: 'tens', fr: 'dizaines', ar: 'الْعَشَرَات' },
  { en: 'hundreds', fr: 'centaines', ar: 'الْمِئَات' },
  { en: 'thousands', fr: 'milliers', ar: 'الْآلَاف' },
  { en: 'ten thousands', fr: 'dizaines de milliers', ar: 'عَشَرَاتُ الْآلَاف' },
];

export const PAPER = defineStrings('columns-paper', {
  plus: { en: 'Add, column by column. Begin with the ones on the right.', fr: 'Additionne, colonne par colonne, en commençant par les unités à droite.', ar: 'نَجْمَعُ عَمُودًا بَعْدَ عَمُود، وَنَبْدَأُ بِالْآحَادِ مِنَ الْيَمِين.' },
  minus: { en: 'Take away, column by column. Begin with the ones on the right.', fr: 'Soustrais, colonne par colonne, en commençant par les unités à droite.', ar: 'نَطْرَحُ عَمُودًا بَعْدَ عَمُود، وَنَبْدَأُ بِالْآحَادِ مِنَ الْيَمِين.' },
  times: { en: 'Multiply, column by column. Begin with the ones on the right.', fr: 'Multiplie, colonne par colonne, en commençant par les unités à droite.', ar: 'نَضْرِبُ عَمُودًا بَعْدَ عَمُود، وَنَبْدَأُ بِالْآحَادِ مِنَ الْيَمِين.' },
  mixed: { en: 'Calculate, column by column. Begin with the ones on the right.', fr: 'Calcule, colonne par colonne, en commençant par les unités à droite.', ar: 'نَحْسُبُ عَمُودًا بَعْدَ عَمُود، وَنَبْدَأُ بِالْآحَادِ مِنَ الْيَمِين.' },
});
