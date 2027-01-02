import { defineStrings, type Phrase } from '@zero1/i18n';
import type { Direction } from './world.ts';

/** What children hear: help and the last word of a round. The rest is for those who cannot see the screen. */
export const S = defineStrings('crane', {
  up: { en: 'Up', fr: 'En haut', ar: 'إِلَى الْأَعْلَى' },
  down: { en: 'Down', fr: 'En bas', ar: 'إِلَى الْأَسْفَل' },
  left: { en: 'Left', fr: 'À gauche', ar: 'إِلَى الْيَسَار' },
  right: { en: 'Right', fr: 'À droite', ar: 'إِلَى الْيَمِين' },
  pad: { en: 'Steer the crane', fr: 'Pilote la grue', ar: 'قِيَادَةُ الرَّافِعَة' },

  yard: {
    en: 'The crane and its things. The arrow keys steer, the space bar goes to the next thing.',
    fr: 'La grue et ses objets. Les flèches la font bouger, la barre d’espace passe à l’objet suivant.',
    ar: 'الرَّافِعَةُ وَأَشْيَاؤُهَا. نُحَرِّكُهَا بِالْأَسْهُم، وَنَنْتَقِلُ إِلَى الشَّيْءِ التَّالِي بِمِفْتَاحِ الْمَسَافَة.',
  },
  plan: { en: 'The plan: {things}', fr: 'Le plan : {things}', ar: 'الْمُخَطَّط: {things}' },
  /** A thing or a post and where it stands. */
  at: { en: '{name}: column {x}, row {y}', fr: '{name} : colonne {x}, rangée {y}', ar: '{name}: الْعَمُودُ {x}، الصَّفُّ {y}' },
  cell: { en: 'column {x}, row {y}', fr: 'colonne {x}, rangée {y}', ar: 'الْعَمُودُ {x}، الصَّفُّ {y}' },
  post: { en: 'Post', fr: 'Poteau', ar: 'عَمُودٌ حَاجِز' },

  carries: { en: 'The crane carries: {name}', fr: 'La grue porte : {name}', ar: 'تَحْمِلُ الرَّافِعَة: {name}' },
  blocked: { en: 'In the way: {name}', fr: 'Sur le chemin : {name}', ar: 'فِي الطَّرِيق: {name}' },
  edge: { en: 'The crane cannot go further.', fr: 'La grue ne va pas plus loin.', ar: 'لَا تَصِلُ الرَّافِعَةُ إِلَى أَبْعَدَ مِنْ هُنَا.' },
  home: { en: 'In its place: {name}', fr: 'À sa place : {name}', ar: 'فِي الْمَكَانِ الصَّحِيح: {name}' },
  notHome: { en: 'Not in its place yet: {name}', fr: 'Pas encore à sa place : {name}', ar: 'بَقِيَ أَنْ نَنْقُل: {name}' },
  here: { en: 'Here is the right place: {name}!', fr: 'Voici la bonne place : {name} !', ar: 'هُنَا الْمَكَانُ الصَّحِيح: {name}!' },
  done: { en: 'Everything looks like the plan.', fr: 'Tout est comme sur le plan.', ar: 'كُلُّ شَيْءٍ كَمَا فِي الْمُخَطَّط.' },
});

export const DIRECTION_NAMES: Record<Direction, Phrase> = { up: S.up, right: S.right, down: S.down, left: S.left };

/** What there is to do on paper. */
export const PAPER = defineStrings('crane.paper', {
  draw: { en: 'Draw everything into the empty boxes, just as on the plan.', fr: 'Dessine tout dans les cases vides, comme sur le plan.', ar: 'نَرْسُمُ كُلَّ شَيْءٍ فِي الْمُرَبَّعَاتِ الْفَارِغَةِ كَمَا فِي الْمُخَطَّط.' },
});
