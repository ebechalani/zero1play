import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('typing', {
  done: { en: 'I’m done', fr: 'J’ai fini', ar: 'اِنْتَهَيْنَا' },
  letter: { en: 'Letter {letter}', fr: 'Lettre {letter}', ar: 'الْحَرْفُ {letter}' },
  dots: { en: 'A die', fr: 'Un dé', ar: 'حَجَرُ نَرْد' },
  pair: { en: 'Two dice', fr: 'Deux dés', ar: 'حَجَرَا نَرْد' },
  domino: { en: 'A domino', fr: 'Un domino', ar: 'حَجَرُ دُومِينُو' },
  last: { en: 'Your last keys', fr: 'Tes dernières touches', ar: 'آخِرُ الْمَفَاتِيح' },
  again: { en: 'Hear it again', fr: 'Réécouter', ar: 'لِنَسْمَعْ مَرَّةً أُخْرَى' },
  progress: { en: '{done} of {count} letters', fr: '{done} lettres sur {count}', ar: '{done} مِنْ {count} حُرُوف' },
  paper: { en: 'Your page', fr: 'Ta page', ar: 'صَفْحَتُنَا' },
  bigger: { en: 'Bigger letters', fr: 'Agrandir les lettres', ar: 'تَكْبِيرُ الْحُرُوف' },
  smaller: { en: 'Smaller letters', fr: 'Réduire les lettres', ar: 'تَصْغِيرُ الْحُرُوف' },
  read: { en: 'Read my page aloud', fr: 'Lire ma page à voix haute', ar: 'قِرَاءَةُ الصَّفْحَة' },
  /** Said instead of the text of the child when the voice comes from the internet. */
  lovely: { en: 'What a lovely page!', fr: 'Quelle belle page !', ar: 'مَا أَجْمَلَ هٰذِهِ الصَّفْحَة!' },
  onPaper: { en: 'Write the word: one letter in each box.', fr: 'Écris le mot : une lettre dans chaque case.', ar: 'نَكْتُبُ الْكَلِمَة: حَرْفٌ فِي كُلِّ مُرَبَّع.' },
});
