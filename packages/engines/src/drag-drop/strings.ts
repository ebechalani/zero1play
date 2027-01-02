import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('drag-drop', {
  /** Said with a hint. The places glow or turn pale at the same moment. */
  either: { en: '{thing}. Here or there?', fr: '{thing}. Ici ou là ?', ar: '{thing}. هُنَا أَمْ هُنَاكَ؟' },
  here: { en: '{thing}. Here!', fr: '{thing}. Ici !', ar: '{thing}. هُنَا!' },

  aside: { en: 'This picture has no place here. Let it rest.', fr: 'Cette image n’a pas de place ici. Laisse-la se reposer.', ar: 'لَيْسَ لِهٰذِهِ الصُّورَةِ مَكَانٌ هُنَا. لِنَتْرُكْهَا تَسْتَرِيح.' },
  /* Only heard, by children who use a screen reader. */
  shadow: { en: '{name}, shadow', fr: '{name}, ombre', ar: '{name}، ظِلّ' },
  word: { en: '{name}, word', fr: '{name}, mot', ar: '{name}، كَلِمَة' },
  picture: { en: 'Picture {n}', fr: 'Image {n}', ar: 'صُورَةٌ {n}' },
});

/** On paper nobody drags. */
export const PAPER = defineStrings('drag-drop.paper', {
  shadow: { en: 'Draw a line from each picture to its shadow.', fr: 'Relie chaque image à son ombre.', ar: 'نَصِلُ كُلَّ صُورَةٍ بِظِلِّهَا.' },
  pairs: { en: 'Draw a line between things that belong together.', fr: 'Relie les choses qui vont ensemble.', ar: 'نَصِلُ كُلَّ شَيْءٍ بِرَفِيقِه.' },
  words: { en: 'Draw a line from each picture to its word.', fr: 'Relie chaque image à son mot.', ar: 'نَصِلُ كُلَّ صُورَةٍ بِكَلِمَتِهَا.' },
  alone: { en: 'Some pictures stay alone.', fr: 'Certaines images restent seules.', ar: 'تَبْقَى بَعْضُ الصُّوَرِ وَحْدَهَا.' },
});
