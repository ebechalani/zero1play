import { defineStrings } from '@zero1/i18n';

/** Texts of the shared game parts. Most of them are only heard: they are for screen readers. */
export const S = defineStrings('stage', {
  shadow: { en: 'Shadow: {name}', fr: 'Ombre : {name}', ar: 'ظِلّ: {name}' },

  chosen: { en: 'Your choice', fr: 'Ton choix', ar: 'اِخْتِيَارُك' },
  correct: { en: 'Right', fr: 'Bravo', ar: 'صَحِيح' },
  retry: { en: 'Try again', fr: 'Essaie encore', ar: 'لِنُحَاوِلْ مَرَّةً أُخْرَى' },
  hint: { en: 'Look here', fr: 'Regarde ici', ar: 'لِنَنْظُرْ هُنَا' },
  matched: { en: 'Done', fr: 'C’est fait', ar: 'تَمّ' },
  unknown: { en: '?', fr: '?', ar: '؟' },

  howToMove: {
    en: 'Press Enter to pick it up. Choose a place with the arrow keys or the Tab key and press Enter again. Escape puts it back.',
    fr: 'Appuie sur Entrée pour prendre la pièce. Choisis une place avec les flèches ou la touche Tab, puis appuie encore sur Entrée. Échap la remet à sa place.',
    ar: 'نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ لِنَأْخُذَ الْقِطْعَة. نَخْتَارُ مَكَانًا بِالْأَسْهُمِ أَوْ بِمِفْتَاحِ Tab، ثُمَّ نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ مَرَّةً أُخْرَى. مِفْتَاحُ Escape يُعِيدُهَا إِلَى مَكَانِهَا.',
  },
  taken: { en: 'In your hand: {piece}. Choose a place.', fr: 'Dans ta main : {piece}. Choisis une place.', ar: 'فِي الْيَد: {piece}. لِنَخْتَرْ مَكَانًا.' },
  placed: { en: 'Placed: {piece}, {target}.', fr: 'En place : {piece}, {target}.', ar: 'فِي الْمَكَان: {piece}، {target}.' },
  refused: { en: 'Try another place: {piece}.', fr: 'Essaie une autre place : {piece}.', ar: 'لِنُجَرِّبْ مَكَانًا آخَر: {piece}.' },
  home: { en: 'Back where it was: {piece}.', fr: 'De retour à sa place : {piece}.', ar: 'رَجَعَتِ الْقِطْعَةُ إِلَى مَكَانِهَا: {piece}.' },
  putHere: { en: 'Put it here: {target}', fr: 'Poser ici : {target}', ar: 'لِنَضَعْهَا هُنَا: {target}' },

  name: { en: 'Name', fr: 'Prénom', ar: 'اَلِاسْم' },
  date: { en: 'Date', fr: 'Date', ar: 'اَلتَّارِيخ' },
  answers: { en: 'Answers', fr: 'Corrigé', ar: 'اَلْحَلّ' },
  page: { en: 'Page {n} of {count}', fr: 'Page {n} sur {count}', ar: 'اَلصَّفْحَةُ {n} مِنْ {count}' },
});

/** Stands where the answer will be. In Arabic it looks the other way. */
export const UNKNOWN = S.unknown;

/** The same moments when things are connected with ropes instead of moved. */
export const ROPE = defineStrings('rope', {
  howToMove: {
    en: 'Press Enter to take the rope. Choose where it belongs with the arrow keys or the Tab key and press Enter again. Escape lets it go.',
    fr: 'Appuie sur Entrée pour prendre la corde. Choisis où l’attacher avec les flèches ou la touche Tab, puis appuie encore sur Entrée. Échap la lâche.',
    ar: 'نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ لِنُمْسِكَ الْحَبْل. نَخْتَارُ بِالْأَسْهُمِ أَوْ بِمِفْتَاحِ Tab أَيْنَ نَرْبِطُهُ، ثُمَّ نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ مَرَّةً أُخْرَى. مِفْتَاحُ Escape يَتْرُكُه.',
  },
  taken: { en: 'The rope starts at: {piece}. Choose where it belongs.', fr: 'La corde part de : {piece}. Choisis où l’attacher.', ar: 'يَبْدَأُ الْحَبْلُ مِنْ: {piece}. لِنَخْتَرْ أَيْنَ نَرْبِطُه.' },
  placed: { en: 'Connected: {piece}, {target}.', fr: 'C’est relié : {piece}, {target}.', ar: 'تَمَّ الْوَصْل: {piece}، {target}.' },
  refused: { en: 'Try another one for: {piece}.', fr: 'Essaie autre chose pour : {piece}.', ar: 'لِنُجَرِّبْ وَصْلًا آخَر: {piece}.' },
  home: { en: 'The rope is free again: {piece}.', fr: 'La corde est de nouveau libre : {piece}.', ar: 'رَجَعَ الْحَبْلُ إِلَى مَكَانِه: {piece}.' },
  putHere: { en: 'Connect with: {target}', fr: 'Relier à : {target}', ar: 'لِنَصِلْهُ بِهٰذَا: {target}' },
});
