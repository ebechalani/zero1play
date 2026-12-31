import { defineStrings } from '@zero1/i18n';

/** Seen by children. Arabic is fully vowelled. */
export const K = defineStrings('app.pictures', {
  album: { en: 'My album', fr: 'Mon album', ar: 'أَلْبُومِي' },
  /** The name of a hung painting whose game is not on this device any more. */
  mine: { en: 'My picture', fr: 'Mon image', ar: 'صُورَتِي' },
  room: { en: 'Here is room for your pictures.', fr: 'Ici, il y a de la place pour tes images.', ar: 'هُنَا مَكَانٌ لِصُوَرِنَا.' },
  paint: { en: 'Let’s paint!', fr: 'On peint !', ar: 'هَيَّا نَرْسُم!' },
  which: { en: '{name}, picture {n} of {count}', fr: '{name}, image {n} sur {count}', ar: '{name}، اَلصُّورَةُ {n} مِنْ {count}' },
  painted: { en: 'Painted on {date}', fr: 'Peinte le {date}', ar: 'رَسَمْنَاهَا فِي {date}' },
  before: { en: 'The picture before', fr: 'L’image précédente', ar: 'اَلصُّورَةُ السَّابِقَة' },
  after: { en: 'The next picture', fr: 'L’image suivante', ar: 'اَلصُّورَةُ التَّالِيَة' },
  save: { en: 'Save it', fr: 'Enregistrer', ar: 'لِنَحْفَظْهَا' },
  print: { en: 'Print it', fr: 'Imprimer', ar: 'لِنَطْبَعْهَا' },
  hang: { en: 'Hang it up', fr: 'Accrocher', ar: 'لِنُعَلِّقْهَا' },
  takeDown: { en: 'Take it down', fr: 'Décrocher', ar: 'لِنُنْزِلْهَا' },
  hangs: { en: 'It hangs in your room now!', fr: 'Elle est accrochée dans ta chambre !', ar: 'صَارَتْ مُعَلَّقَةً فِي غُرْفَتِنَا!' },
  isDown: { en: 'It is in your album only now.', fr: 'Elle n’est plus que dans ton album.', ar: 'بَقِيَتْ فِي الْأَلْبُومِ فَقَط.' },
  throwAway: { en: 'Throw away', fr: 'Jeter', ar: 'لِنَرْمِهَا' },
  sure: { en: 'Throw this picture away?', fr: 'Jeter cette image ?', ar: 'هَلْ نَرْمِي هٰذِهِ الصُّورَة؟' },
  gone: { en: 'It will not come back.', fr: 'Elle ne reviendra pas.', ar: 'لَنْ تَعُودَ إِلَيْنَا.' },
  keep: { en: 'Keep it', fr: 'La garder', ar: 'لِنَحْتَفِظْ بِهَا' },
  full: {
    en: 'Your album is full. The next picture takes the place of the oldest one.',
    fr: 'Ton album est plein. La prochaine image prendra la place de la plus ancienne.',
    ar: 'اِمْتَلَأَ الْأَلْبُوم. اَلصُّورَةُ الْقَادِمَةُ تَأْخُذُ مَكَانَ أَقْدَمِ صُورَة.',
  },
});

/** Seen by grown-ups. */
export const S = defineStrings('app.pictures.info', {
  notDeleted: { en: 'The picture could not be deleted', fr: 'L’image n’a pas pu être supprimée', ar: 'تعذّر حذف الصورة' },
  tryAgain: { en: 'Please try again.', fr: 'Veuillez réessayer.', ar: 'يُرجى المحاولة مرة أخرى.' },
});
