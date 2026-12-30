import { definePlural, defineStrings } from '@zero1/i18n';

/** Seen by children. Arabic is fully vowelled. */
export const K = defineStrings('app.passport', {
  hello: { en: 'This is your passport. Every world puts its stamp in it.', fr: 'Voici ton passeport. Chaque monde y met son tampon.', ar: 'هٰذَا جَوَازُ سَفَرِنَا. كُلُّ عَالَمٍ يَضَعُ فِيهِ خَتْمَهُ.' },
  stamps: { en: 'My stamps', fr: 'Mes tampons', ar: 'أَخْتَامِي' },
  photo: { en: 'My look', fr: 'Mon look', ar: 'مَظْهَرِي' },
  soon: { en: '{name}, a stamp for later', fr: '{name}, un tampon pour plus tard', ar: '{name}، خَتْمٌ يَنْتَظِرُنَا' },
  done: { en: 'We finished {done} of {count} games here.', fr: 'Jeux terminés ici : {done} sur {count}.', ar: 'أَنْهَيْنَا هُنَا {done} مِنْ {count}.' },
  visitFirst: { en: 'Play here once, and the stamp is yours.', fr: 'Joue ici une fois, et le tampon est à toi.', ar: 'لِنَلْعَبْ هُنَا مَرَّةً، فَيُصْبِحَ الْخَتْمُ لَنَا.' },
  since: { en: 'First visit: {date}', fr: 'Première visite : {date}', ar: 'أَوَّلُ زِيَارَة: {date}' },
  certificate: { en: 'My certificate', fr: 'Mon diplôme', ar: 'شَهَادَتِي' },
  byChallenge: { en: 'Two stars in the big challenge, and the certificate is yours.', fr: 'Deux étoiles au grand défi, et le diplôme est à toi.', ar: 'نَجْمَتَانِ فِي التَّحَدِّي الْكَبِيرِ، وَالشَّهَادَةُ لَنَا.' },
  byGames: { en: 'Finish every game here, and the certificate is yours.', fr: 'Termine tous les jeux d’ici, et le diplôme est à toi.', ar: 'لِنُكْمِلْ كُلَّ الْأَلْعَابِ هُنَا، فَتُصْبِحَ الشَّهَادَةُ لَنَا.' },
  binary: { en: 'My stars, the way a computer writes them', fr: 'Mes étoiles, écrites comme dans un ordinateur', ar: 'نُجُومِي كَمَا يَكْتُبُهَا الْحَاسُوب' },
  binarySaid: { en: '{number}. A computer writes it like this: {digits}.', fr: '{number}. Un ordinateur l’écrit ainsi : {digits}.', ar: '{number}. اَلْحَاسُوبُ يَكْتُبُهُ هٰكَذَا: {digits}.' },
  zero: { en: 'zero', fr: 'zéro', ar: 'صِفْر' },
  one: { en: 'one', fr: 'un', ar: 'وَاحِد' },
});

/** What a child has collected. The number is part of the words, because Arabic has a word of its own for two. */
export const FACTS = {
  star: definePlural('app.passport.stars', {
    en: { one: '{count} star', other: '{count} stars' },
    fr: { one: '{count} étoile', other: '{count} étoiles' },
    ar: { zero: 'نُجُومٌ تَنْتَظِرُنَا', one: 'نَجْمَةٌ وَاحِدَة', two: 'نَجْمَتَان', few: '{count} نُجُوم', many: '{count} نَجْمَة', other: '{count} نَجْمَة' },
  }),
  play: definePlural('app.passport.games', {
    en: { one: '{count} game finished', other: '{count} games finished' },
    fr: { one: '{count} jeu terminé', other: '{count} jeux terminés' },
    ar: { zero: 'أَلْعَابٌ تَنْتَظِرُنَا', one: 'لُعْبَةٌ وَاحِدَة', two: 'لُعْبَتَان', few: '{count} أَلْعَاب', many: '{count} لُعْبَة', other: '{count} لُعْبَة' },
  }),
  trophy: definePlural('app.passport.trophies', {
    en: { one: '{count} trophy', other: '{count} trophies' },
    fr: { one: '{count} trophée', other: '{count} trophées' },
    ar: { zero: 'جَوَائِزُ تَنْتَظِرُنَا', one: 'جَائِزَةٌ وَاحِدَة', two: 'جَائِزَتَان', few: '{count} جَوَائِز', many: '{count} جَائِزَة', other: '{count} جَائِزَة' },
  }),
  search: definePlural('app.passport.discoveries', {
    en: { one: '{count} discovery', other: '{count} discoveries' },
    fr: { one: '{count} découverte', other: '{count} découvertes' },
    ar: { zero: 'اِكْتِشَافَاتٌ تَنْتَظِرُنَا', one: 'اِكْتِشَافٌ وَاحِد', two: 'اِكْتِشَافَان', few: '{count} اِكْتِشَافَات', many: '{count} اِكْتِشَافًا', other: '{count} اِكْتِشَاف' },
  }),
};
