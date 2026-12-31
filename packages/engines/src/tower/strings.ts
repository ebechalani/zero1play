import { definePlural, defineStrings, type Phrase } from '@zero1/i18n';

/** What children read and hear, and what is read out to those who cannot see the towers. */
export const S = defineStrings('tower', {
  poles: { en: 'Three poles with rings', fr: 'Trois tiges avec des anneaux', ar: 'ثَلَاثَةُ أَعْمِدَةٍ عَلَيْهَا حَلَقَات' },
  how: {
    en: 'Take a ring with Enter, choose a pole with the arrows, and put it down with Enter. The keys 1, 2 and 3 work, too.',
    fr: 'Prends un anneau avec Entrée, choisis une tige avec les flèches et pose-le avec Entrée. Les touches 1, 2 et 3 marchent aussi.',
    ar: 'نَأْخُذُ حَلَقَةً بِمِفْتَاحِ الْإِدْخَال، وَنَخْتَارُ عَمُودًا بِالْأَسْهُم، ثُمَّ نَضَعُهَا بِمِفْتَاحِ الْإِدْخَال. وَتَنْفَعُ الْمَفَاتِيحُ 1 وَ2 وَ3 أَيْضًا.',
  },
  pole: { en: 'Pole {n}', fr: 'Tige {n}', ar: 'اَلْعَمُودُ {n}' },
  flagged: { en: 'Pole {n}, with the flag', fr: 'Tige {n}, avec le drapeau', ar: 'اَلْعَمُودُ {n} وَعَلَيْهِ الْعَلَم' },
  empty: { en: 'empty', fr: 'vide', ar: 'فَارِغ' },
  model: { en: 'The tower to build, from the bottom to the top', fr: 'La tour à construire, de bas en haut', ar: 'اَلْبُرْجُ الَّذِي نَبْنِيهِ مِنَ الْأَسْفَلِ إِلَى الْأَعْلَى' },
  sized: { en: '{ring}, size {n}', fr: '{ring}, taille {n}', ar: '{ring}، اَلْحَجْمُ {n}' },

  taken: { en: 'In your hand: {ring}', fr: 'Dans ta main : {ring}', ar: 'فِي يَدِنَا: {ring}' },
  placed: { en: '{ring}: now on pole {n}', fr: '{ring} : maintenant sur la tige {n}', ar: '{ring}: اَلْآنَ عَلَى الْعَمُودِ {n}' },
  home: { en: '{ring}: back on its pole', fr: '{ring} : de retour sur sa tige', ar: '{ring}: عَادَتْ إِلَى عَمُودِهَا' },
  slips: { en: 'Whoops! A big ring slips off a small one.', fr: 'Oups ! Un grand anneau glisse d’un petit.', ar: 'أُوه! اَلْحَلَقَةُ الْكَبِيرَةُ تَنْزَلِقُ عَنِ الصَّغِيرَة.' },
  undone: { en: 'One move back.', fr: 'Un coup en arrière.', ar: 'رَجَعْنَا حَرَكَةً وَاحِدَة.' },
  tipRing: { en: 'Try this one: {ring}', fr: 'Essaie celui-ci : {ring}', ar: 'لِنُجَرِّبْ هٰذِهِ: {ring}' },
  tipPole: { en: '{ring}: to pole {n}', fr: '{ring} : vers la tige {n}', ar: '{ring}: إِلَى الْعَمُودِ {n}' },

  undo: { en: 'One move back', fr: 'Un coup en arrière', ar: 'حَرَكَةٌ إِلَى الْوَرَاء' },
  again: { en: 'Start again', fr: 'Recommencer', ar: 'مِنَ الْبِدَايَة' },

  paperRings: { en: 'Cut out the rings and lay them on pole 1, the biggest at the bottom.', fr: 'Découpe les anneaux et pose-les sur la tige 1, le plus grand en bas.', ar: 'نَقُصُّ الْحَلَقَاتِ وَنَضَعُهَا عَلَى الْعَمُودِ الْأَوَّل، وَالْكُبْرَى فِي الْأَسْفَل.' },
  paperRule: { en: 'Move the tower to the flag. One ring at a time, and never a big one on a small one!', fr: 'Déplace la tour jusqu’au drapeau. Un seul anneau à la fois, et jamais un grand sur un petit !', ar: 'نَنْقُلُ الْبُرْجَ إِلَى الْعَلَم، حَلَقَةً بَعْدَ حَلَقَة، وَلَا نَضَعُ كَبِيرَةً فَوْقَ صَغِيرَة!' },
  paperRingCount: { en: 'Rings', fr: 'Anneaux', ar: 'اَلْحَلَقَات' },
  paperMine: { en: 'My moves', fr: 'Mes coups', ar: 'حَرَكَاتُنَا' },
  paperFewest: { en: 'The fewest moves', fr: 'Le moins de coups possible', ar: 'أَقَلُّ عَدَدٍ مِنَ الْحَرَكَات' },
});

/** The rings by their numbers. */
export const RING_NAMES: Record<number, Phrase> = defineStrings('tower.ring', {
  0: { en: 'the red ring', fr: 'l’anneau rouge', ar: 'اَلْحَلَقَةُ الْحَمْرَاء' },
  1: { en: 'the orange ring', fr: 'l’anneau orange', ar: 'اَلْحَلَقَةُ الْبُرْتُقَالِيَّة' },
  2: { en: 'the yellow ring', fr: 'l’anneau jaune', ar: 'اَلْحَلَقَةُ الصَّفْرَاء' },
  3: { en: 'the green ring', fr: 'l’anneau vert', ar: 'اَلْحَلَقَةُ الْخَضْرَاء' },
  4: { en: 'the turquoise ring', fr: 'l’anneau turquoise', ar: 'اَلْحَلَقَةُ الْفَيْرُوزِيَّة' },
  5: { en: 'the blue ring', fr: 'l’anneau bleu', ar: 'اَلْحَلَقَةُ الزَّرْقَاء' },
  6: { en: 'the purple ring', fr: 'l’anneau violet', ar: 'اَلْحَلَقَةُ الْبَنَفْسَجِيَّة' },
});

/** So far. */
export const MOVES = definePlural('tower.moves', {
  en: { one: '1 move', other: '{count} moves' },
  fr: { one: '{count} coup', other: '{count} coups' },
  ar: { zero: 'لَا حَرَكَات', one: 'حَرَكَةٌ وَاحِدَة', two: 'حَرَكَتَان', few: '{count} حَرَكَات', many: '{count} حَرَكَةً', other: '{count} حَرَكَة' },
});
/** Said at the end when nobody could do it better. */
export const FEWEST = definePlural('tower.fewest', {
  en: { one: 'Only 1 move! Nobody can do it with fewer.', other: 'Only {count} moves! Nobody can do it with fewer.' },
  fr: { one: '{count} seul coup ! Impossible de faire moins.', other: '{count} coups seulement ! Impossible de faire moins.' },
  ar: {
    one: 'حَرَكَةٌ وَاحِدَةٌ فَقَطْ! لَا يُمْكِنُ بِأَقَلّ.', two: 'حَرَكَتَانِ فَقَطْ! لَا يُمْكِنُ بِأَقَلّ.', few: '{count} حَرَكَاتٍ فَقَطْ! لَا يُمْكِنُ بِأَقَلّ.',
    many: '{count} حَرَكَةً فَقَطْ! لَا يُمْكِنُ بِأَقَلّ.', other: '{count} حَرَكَةٍ فَقَطْ! لَا يُمْكِنُ بِأَقَلّ.',
  },
});
/** Said when there is a shorter way. */
export const RIDDLE = definePlural('tower.riddle', {
  en: { one: 'The tower stands! A riddle: it works with 1 move.', other: 'The tower stands! A riddle: it works with {count} moves.' },
  fr: { one: 'La tour est là ! Une devinette : ça marche en {count} coup.', other: 'La tour est là ! Une devinette : ça marche en {count} coups.' },
  ar: {
    one: 'اِكْتَمَلَ الْبُرْج! وَهٰذِهِ أُحْجِيَّة: تَكْفِي حَرَكَةٌ وَاحِدَة.', two: 'اِكْتَمَلَ الْبُرْج! وَهٰذِهِ أُحْجِيَّة: تَكْفِي حَرَكَتَان.', few: 'اِكْتَمَلَ الْبُرْج! وَهٰذِهِ أُحْجِيَّة: تَكْفِي {count} حَرَكَات.',
    many: 'اِكْتَمَلَ الْبُرْج! وَهٰذِهِ أُحْجِيَّة: تَكْفِي {count} حَرَكَة.', other: 'اِكْتَمَلَ الْبُرْج! وَهٰذِهِ أُحْجِيَّة: تَكْفِي {count} حَرَكَة.',
  },
});
