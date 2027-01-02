import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('pointer', {
  /* Only heard, by children who use a screen reader. */
  shelf: { en: 'Friends who are home', fr: 'Les amis rentrés à la maison', ar: 'اَلْأَصْدِقَاءُ الَّذِينَ عَادُوا إِلَى الْبَيْت' },
  hidden: { en: 'Something is hiding here', fr: 'Quelque chose se cache ici', ar: 'شَيْءٌ مَا يَخْتَبِئُ هُنَا' },
  patch: { en: 'Piece {n}', fr: 'Morceau {n}', ar: 'قِطْعَةٌ {n}' },
  door: { en: 'Door {n}', fr: 'Porte {n}', ar: 'بَابٌ {n}' },
  left: { en: 'Left', fr: 'Gauche', ar: 'يَسَار' },
  right: { en: 'Right', fr: 'Droite', ar: 'يَمِين' },
  mouse: { en: 'The mouse', fr: 'La souris', ar: 'اَلْفَأْرَة' },
  leftBasket: { en: 'Left basket: {names}', fr: 'Panier de gauche : {names}', ar: 'اَلسَّلَّةُ الْيُسْرَى: {names}' },
  rightBasket: { en: 'Right basket: {names}', fr: 'Panier de droite : {names}', ar: 'اَلسَّلَّةُ الْيُمْنَى: {names}' },

  /** Said with a hint. */
  goesLeft: { en: '{name}: to the left!', fr: '{name} : à gauche !', ar: '{name}: إِلَى الْيَسَار!' },
  goesRight: { en: '{name}: to the right!', fr: '{name} : à droite !', ar: '{name}: إِلَى الْيَمِين!' },
  /** Said when the signs of the two baskets have changed places. */
  swapped: { en: 'Oh! The baskets have changed places.', fr: 'Oh ! Les paniers ont changé de place.', ar: 'أُوه! تَبَادَلَتِ السَّلَّتَانِ مَكَانَيْهِمَا.' },

  closer: { en: 'Closer', fr: 'Plus près', ar: 'أَقْرَب' },
  away: { en: 'Further away', fr: 'Plus loin', ar: 'أَبْعَد' },
  view: {
    en: 'The landscape. Arrows move it, Enter looks closer.',
    fr: 'Le paysage. Les flèches le déplacent, Entrée le rapproche.',
    ar: 'اَلْمَنْظَر. اَلْأَسْهُمُ تُحَرِّكُهُ، وَمِفْتَاحُ الْإِدْخَالِ يُقَرِّبُهُ.',
  },
  find: { en: 'Find this: {name}', fr: 'À trouver : {name}', ar: 'لِنَبْحَثْ عَنْ: {name}' },
  found: { en: 'Found: {name}', fr: 'Trouvé : {name}', ar: 'وَجَدْنَا: {name}' },

  leftPad: { en: 'Left pad', fr: 'Coussin de gauche', ar: 'اَلْوِسَادَةُ الْيُسْرَى' },
  rightPad: { en: 'Right pad', fr: 'Coussin de droite', ar: 'اَلْوِسَادَةُ الْيُمْنَى' },
  throws: { en: 'Throws: {n} of {all}', fr: 'Lancers : {n} sur {all}', ar: 'اَلرَّمَيَات: {n} مِنْ {all}' },
});
