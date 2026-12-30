import { defineStrings } from '@zero1/i18n';

/** What is only heard, by children who use a screen reader. */
export const S = defineStrings('listen-select', {
  listen: { en: 'Listen again', fr: 'Écouter encore', ar: 'اِسْتِمَاعٌ مِنْ جَدِيد' },
  /** When the word is written on the toy. */
  read: { en: 'Listen again: {word}', fr: 'Écouter encore : {word}', ar: 'اِسْتِمَاعٌ مِنْ جَدِيد: {word}' },
  pictures: { en: 'Pictures to choose from', fr: 'Images à choisir', ar: 'صُوَرٌ لِلِاخْتِيَار' },
  /** For a picture without a name. */
  picture: { en: 'Picture {n}', fr: 'Image {n}', ar: 'اَلصُّورَةُ {n}' },
  right: { en: '{name}. That is it!', fr: '{name}. C’est ça !', ar: '{name}. هٰذَا صَحِيح!' },
  again: { en: '{name}. Let us listen again.', fr: '{name}. Écoutons encore.', ar: '{name}. لِنَسْتَمِعْ مَرَّةً أُخْرَى.' },
  oneOf: { en: 'It is one of these: {names}.', fr: 'C’est une de ces images : {names}.', ar: 'اَلْجَوَابُ بَيْنَ هٰذِهِ الصُّوَر: {names}.' },
  shown: { en: 'The answer: {name}', fr: 'La réponse : {name}', ar: 'اَلْجَوَاب: {name}' },
  glows: { en: 'This picture glows: {name}.', fr: 'Cette image brille : {name}.', ar: 'هٰذِهِ الصُّورَةُ تُضِيء: {name}.' },
});

/** On paper somebody reads the words aloud. */
export const PAPER = defineStrings('listen-select.paper', {
  readWord: { en: 'Listen to the word and read it, then tick its picture.', fr: 'Écoute le mot et lis-le, puis coche son image.', ar: 'نَسْتَمِعُ إِلَى الْكَلِمَةِ وَنَقْرَؤُهَا، ثُمَّ نَضَعُ عَلَامَةً عِنْدَ صُورَتِهَا.' },
  tickWord: { en: 'Listen to the word, then tick its picture.', fr: 'Écoute le mot, puis coche son image.', ar: 'نَسْتَمِعُ إِلَى الْكَلِمَةِ، ثُمَّ نَضَعُ عَلَامَةً عِنْدَ صُورَتِهَا.' },
  tickSound: { en: 'Listen to the sound. What makes it? Tick the picture.', fr: 'Écoute. Qu’est-ce qui fait ce bruit ? Coche la bonne image.', ar: 'نَسْتَمِعُ إِلَى الصَّوْت. مَا الَّذِي يُصْدِرُه؟ نَضَعُ عَلَامَةً عِنْدَ صُورَتِه.' },
  readWords: { en: 'Read these words aloud, one for each number.', fr: 'Lisez ces mots à voix haute, un pour chaque numéro.', ar: 'تُقْرَأُ هٰذِهِ الْكَلِمَاتُ بِصَوْتٍ عَالٍ، كَلِمَةٌ لِكُلِّ رَقْم.' },
  makeSounds: { en: 'Make or play the sound of these things, one for each number.', fr: 'Pour chaque numéro, imitez le bruit ou faites-le entendre.', ar: 'يُقَلَّدُ صَوْتُ هٰذِهِ الْأَشْيَاءِ أَوْ يُسْمَعُ، شَيْءٌ لِكُلِّ رَقْم.' },
});
