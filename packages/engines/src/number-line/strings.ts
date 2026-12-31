import { definePlural, defineStrings } from '@zero1/i18n';

export const S = defineStrings('number-line', {
  unknown: { en: '?', fr: '?', ar: '؟' },
  numbers: { en: 'Numbers', fr: 'Nombres', ar: 'الْأَعْدَاد' },
  /* The street */
  street: { en: 'A street with houses', fr: 'Une rue avec des maisons', ar: 'شَارِعٌ فِيهِ بُيُوت' },
  house: { en: 'House {n}', fr: 'Maison {n}', ar: 'الْبَيْتُ {n}' },
  empty: { en: 'A house without a number', fr: 'Une maison sans nombre', ar: 'بَيْتٌ بِلَا عَدَد' },
  /* The ruler */
  ruler: { en: 'A ruler from {from} to {to}', fr: 'Une règle de {from} à {to}', ar: 'مِسْطَرَةٌ مِنْ {from} إِلَى {to}' },
  flagAfter: { en: 'The flag stands {count} marks after {n}.', fr: 'Le drapeau est {count} repères après {n}.', ar: 'الْعَلَمُ بَعْدَ {n} بِعَلَامَات: {count}.' },
  flagOn: { en: 'The flag stands on {n}.', fr: 'Le drapeau est sur {n}.', ar: 'الْعَلَمُ عَلَى {n}.' },
  /* Planting the flag */
  wanted: { en: 'A flag with the number {n}', fr: 'Un drapeau avec le nombre {n}', ar: 'عَلَمٌ عَلَيْهِ الْعَدَدُ {n}' },
  putFlag: { en: 'Where does {n} belong?', fr: 'Où va le nombre {n} ?', ar: 'أَيْنَ مَكَانُ الْعَدَدِ {n}؟' },
  atMark: { en: '{count} marks after {n}', fr: '{count} repères après {n}', ar: 'بَعْدَ {n} بِعَلَامَات: {count}' },
  atShare: { en: '{n} hundredths of the way', fr: '{n} centièmes du chemin', ar: '{n} مِنْ مِئَةٍ مِنَ الطَّرِيق' },
  keys: { en: 'The arrow keys move the flag, Enter plants it.', fr: 'Les flèches déplacent le drapeau, Entrée le plante.', ar: 'الْأَسْهُمُ تُحَرِّكُ الْعَلَم، وَمِفْتَاحُ الْإِدْخَالِ يَغْرِسُهُ.' },
  here: { en: 'Here lives {n}.', fr: 'Ici habite {n}.', ar: 'هُنَا يَسْكُنُ {n}.' },
  about: { en: 'This is about {n}.', fr: 'Ici, c’est environ {n}.', ar: 'هُنَا تَقْرِيبًا {n}.' },
  back: { en: 'See the numbers before', fr: 'Voir les nombres d’avant', ar: 'نَرَى الْأَعْدَادَ السَّابِقَة' },
  on: { en: 'See the numbers after', fr: 'Voir les nombres d’après', ar: 'نَرَى الْأَعْدَادَ التَّالِيَة' },
  /* The stones */
  stones: { en: 'Stones from {from} to {to}. Your friend stands on {n} and wants to get to {goal}.', fr: 'Des pierres de {from} à {to}. Ton ami est sur {n} et veut aller à {goal}.', ar: 'حِجَارَةٌ مِنْ {from} إِلَى {to}. الصَّدِيقُ عَلَى {n} وَيُرِيدُ أَنْ يَصِلَ إِلَى {goal}.' },
  stone: { en: 'Stone {n}', fr: 'Pierre {n}', ar: 'الْحَجَرُ {n}' },
  short: { en: 'Not there yet. The friend jumps back.', fr: 'Pas encore arrivé. Ton ami revient.', ar: 'لَمْ نَصِلْ بَعْد. يَعُودُ الصَّدِيقُ إِلَى مَكَانِهِ.' },
  far: { en: 'Too far! The friend jumps back.', fr: 'Trop loin ! Ton ami revient.', ar: 'ابْتَعَدْنَا كَثِيرًا! يَعُودُ الصَّدِيقُ إِلَى مَكَانِهِ.' },
  ten: { en: 'We are at the ten: {n}. And now to the end!', fr: 'Voilà la dizaine : {n}. Et maintenant, jusqu’au bout !', ar: 'وَصَلْنَا إِلَى الْعَشَرَة: {n}. وَالْآنَ إِلَى النِّهَايَة!' },
});

export const P = {
  jumps: definePlural('number-line.jumps', {
    en: { one: '{count} jump', other: '{count} jumps' },
    fr: { one: '{count} saut', other: '{count} sauts' },
    ar: { zero: '{count} قَفْزَة', one: 'قَفْزَةٌ وَاحِدَة', two: 'قَفْزَتَان', few: '{count} قَفَزَات', many: '{count} قَفْزَة', other: '{count} قَفْزَة' },
  }),
};

/** What to do with a pencil. */
export const PAPER = defineStrings('number-line.paper', {
  neighbours: { en: 'Write the missing numbers on the houses.', fr: 'Écris les nombres qui manquent sur les maisons.', ar: 'نَكْتُبُ الْأَعْدَادَ النَّاقِصَةَ عَلَى الْبُيُوت.' },
  read: { en: 'Which number does the flag show? Write it on the flag.', fr: 'Quel nombre le drapeau montre-t-il ? Écris-le sur le drapeau.', ar: 'عَلَى أَيِّ عَدَدٍ يَدُلُّ الْعَلَم؟ نَكْتُبُهُ عَلَى الْعَلَم.' },
  place: { en: 'Draw a line from the flag to the place of its number.', fr: 'Trace un trait du drapeau jusqu’à la place de son nombre.', ar: 'نَرْسُمُ خَطًّا مِنَ الْعَلَمِ إِلَى مَكَانِ عَدَدِهِ.' },
});
