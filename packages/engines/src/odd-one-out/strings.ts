import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('odd-one-out', {
  things: { en: 'Things to choose from', fr: 'Éléments à choisir', ar: 'أَشْيَاءُ لِلِاخْتِيَار' },
  picture: { en: 'Picture {n}', fr: 'Image {n}', ar: 'اَلصُّورَةُ {n}' },
  listen: { en: 'Listen to all of them again', fr: 'Tout réécouter', ar: 'اِسْتِمَاعٌ مِنْ جَدِيد' },
  /** For pictures that a teacher has put together. Nobody else knows why. */
  together: { en: 'These belong together.', fr: 'Ces images vont ensemble.', ar: 'هٰذِهِ الصُّوَرُ مِنْ مَجْمُوعَةٍ وَاحِدَة.' },
  /** The first hint, when there is no better question. */
  look: { en: 'What do the others have in common?', fr: 'Qu’est-ce que les autres ont en commun ?', ar: 'مَا الَّذِي يَجْمَعُ الْبَقِيَّة؟' },
  same: { en: 'Which ones are of the same kind?', fr: 'Lesquels sont de la même sorte ?', ar: 'أَيُّهَا مِنَ النَّوْعِ نَفْسِه؟' },
  /** The second hint: one steps aside. */
  aside: { en: 'This one belongs to the others.', fr: 'Celui-ci va avec les autres.', ar: 'هٰذَا يَنْتَمِي إِلَى الْبَقِيَّة.' },
});

/** What a figure looks like, for children who only hear it. */
export const LOOKS = defineStrings('odd-one-out.looks', {
  circle: { en: 'Circle', fr: 'Cercle', ar: 'دَائِرَة' },
  square: { en: 'Square', fr: 'Carré', ar: 'مُرَبَّع' },
  triangle: { en: 'Triangle', fr: 'Triangle', ar: 'مُثَلَّث' },
  star: { en: 'Star', fr: 'Étoile', ar: 'نَجْمَة' },
  heart: { en: 'Heart', fr: 'Cœur', ar: 'قَلْب' },
  pentagon: { en: 'Five corners', fr: 'Pentagone', ar: 'مُخَمَّس' },
  hexagon: { en: 'Six corners', fr: 'Hexagone', ar: 'مُسَدَّس' },
  fish: { en: 'Fish', fr: 'Poisson', ar: 'سَمَكَة' },
  butterfly: { en: 'Butterfly', fr: 'Papillon', ar: 'فَرَاشَة' },
  blocks: { en: 'Cubes', fr: 'Cubes', ar: 'مُكَعَّبَات' },
  beetle: { en: 'Ladybird', fr: 'Coccinelle', ar: 'دُعْسُوقَة' },
  blue: { en: 'blue', fr: 'bleu', ar: 'أَزْرَق' },
  yellow: { en: 'yellow', fr: 'jaune', ar: 'أَصْفَر' },
  red: { en: 'red', fr: 'rouge', ar: 'أَحْمَر' },
  green: { en: 'green', fr: 'vert', ar: 'أَخْضَر' },
  purple: { en: 'purple', fr: 'violet', ar: 'بَنَفْسَجِيّ' },
  orange: { en: 'orange', fr: 'orange', ar: 'بُرْتُقَالِيّ' },
  pink: { en: 'pink', fr: 'rose', ar: 'زَهْرِيّ' },
  small: { en: 'small', fr: 'de petite taille', ar: 'بِحَجْمٍ صَغِير' },
  striped: { en: 'with stripes', fr: 'avec des rayures', ar: 'بِخُطُوط' },
  dots: { en: 'dots: {n}', fr: 'points : {n}', ar: 'اَلنِّقَاط: {n}' },
  inside: { en: 'inside: {shape}', fr: 'dedans : {shape}', ar: 'فِي الدَّاخِل: {shape}' },
  wings: { en: 'left wing: {left}, right wing: {right}', fr: 'aile gauche : {left}, aile droite : {right}', ar: 'اَلْجَنَاحُ الْأَيْسَر: {left}، اَلْجَنَاحُ الْأَيْمَن: {right}' },
  /** Rows of cubes from top to bottom, each as its places from left to right. */
  rows: { en: 'places in each row: {rows}', fr: 'places dans chaque rangée : {rows}', ar: 'اَلْأَمَاكِنُ فِي كُلِّ صَفّ: {rows}' },
  right: { en: 'swims to the right', fr: 'nage vers la droite', ar: 'تَسْبَحُ إِلَى الْيَمِين' },
  left: { en: 'swims to the left', fr: 'nage vers la gauche', ar: 'تَسْبَحُ إِلَى الْيَسَار' },
  up: { en: 'swims up', fr: 'nage vers le haut', ar: 'تَسْبَحُ إِلَى الْأَعْلَى' },
  down: { en: 'swims down', fr: 'nage vers le bas', ar: 'تَسْبَحُ إِلَى الْأَسْفَل' },
});

/** On paper. */
export const PAPER = defineStrings('odd-one-out.paper', {
  cross: { en: 'One in each row does not belong. Cross it out.', fr: 'Dans chaque rangée, il y a un intrus. Barre-le.', ar: 'فِي كُلِّ صَفٍّ وَاحِدٌ لَا يَنْتَمِي إِلَى الْبَقِيَّة. نَضَعُ عَلَيْهِ إِشَارَةَ ×.' },
  why: { en: 'What do the others have in common?', fr: 'Quel est le point commun des autres ?', ar: 'مَا الَّذِي يَجْمَعُ الْبَقِيَّة؟' },
});
