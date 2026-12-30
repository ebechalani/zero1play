import { defineStrings } from '@zero1/i18n';

/** What is only heard, by children who use a screen reader. */
export const S = defineStrings('match-words', {
  listen: { en: 'Listen: {name}', fr: 'Écouter : {name}', ar: 'اِسْتِمَاع: {name}' },
  picture: { en: '{name}, picture', fr: '{name}, image', ar: '{name}، صُورَة' },
  word: { en: '{name}, word', fr: '{name}, mot', ar: '{name}، كَلِمَة' },
  together: { en: '{name}. Picture and word belong together.', fr: '{name}. L’image et le mot vont ensemble.', ar: '{name}. اَلصُّورَةُ وَالْكَلِمَةُ مَعًا.' },
  lookAgain: { en: '{name}. Let us look again.', fr: '{name}. Regardons encore.', ar: '{name}. لِنَنْظُرْ مَرَّةً أُخْرَى.' },
});

/** On paper nobody listens or pulls ropes. */
export const PAPER = defineStrings('match-words.paper', {
  tickWord: { en: 'Tick the word for each picture, then write it.', fr: 'Coche le mot de chaque image, puis écris-le.', ar: 'نَضَعُ عَلَامَةً عِنْدَ كَلِمَةِ كُلِّ صُورَةٍ، ثُمَّ نَكْتُبُهَا.' },
  tickPicture: { en: 'Read the word, then tick its picture.', fr: 'Lis le mot, puis coche son image.', ar: 'نَقْرَأُ الْكَلِمَةَ، ثُمَّ نَضَعُ عَلَامَةً تَحْتَ صُورَتِهَا.' },
  join: { en: 'Join each picture with its word.', fr: 'Relie chaque image à son mot.', ar: 'نَصِلُ كُلَّ صُورَةٍ بِكَلِمَتِهَا.' },
});
