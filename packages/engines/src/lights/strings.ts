import { definePlural, defineStrings } from '@zero1/i18n';

/** What children read and hear, and what is read out to those who cannot see the house. */
export const S = defineStrings('lights', {
  house: { en: 'The windows of the house', fr: 'Les fenêtres de la maison', ar: 'نَوَافِذُ الْبَيْت' },
  lit: { en: 'Row {row}, window {column}: light on', fr: 'Rangée {row}, fenêtre {column} : allumée', ar: 'اَلصَّفُّ {row}، النَّافِذَةُ {column}: مُضَاءَة' },
  dark: { en: 'Row {row}, window {column}: dark', fr: 'Rangée {row}, fenêtre {column} : éteinte', ar: 'اَلصَّفُّ {row}، النَّافِذَةُ {column}: مُظْلِمَة' },
  again: { en: 'Start again', fr: 'Recommencer', ar: 'مِنَ الْبِدَايَة' },
  sleep: { en: 'The friends want to sleep: all lights off!', fr: 'Les amis veulent dormir : éteins tout !', ar: 'اَلْأَصْدِقَاءُ يُرِيدُونَ النَّوْم: لِنُطْفِئْ كُلَّ الْأَضْوَاء!' },
  party: { en: 'The friends want a party: all lights on!', fr: 'Les amis veulent faire la fête : allume tout !', ar: 'اَلْأَصْدِقَاءُ يُرِيدُونَ حَفْلَة: لِنُضِئْ كُلَّ الْأَضْوَاء!' },
  tip: { en: 'Try row {row}, window {column}.', fr: 'Essaie la rangée {row}, fenêtre {column}.', ar: 'لِنُجَرِّبِ الصَّفَّ {row}، النَّافِذَةَ {column}.' },
  tips: { en: 'Press every window with a small moon.', fr: 'Touche toutes les fenêtres où il y a une petite lune.', ar: 'لِنَلْمِسْ كُلَّ نَافِذَةٍ عَلَيْهَا هِلَالٌ صَغِير.' },
  partyTips: { en: 'Press every window with a small balloon.', fr: 'Touche toutes les fenêtres où il y a un petit ballon.', ar: 'لِنَلْمِسْ كُلَّ نَافِذَةٍ عَلَيْهَا بَالُونٌ صَغِير.' },
  /** The last words. */
  goodNight: { en: 'Good night, everybody!', fr: 'Bonne nuit, tout le monde !', ar: 'تُصْبِحُونَ عَلَى خَيْر!' },
  hooray: { en: 'Let the party begin!', fr: 'Que la fête commence !', ar: 'لِتَبْدَأِ الْحَفْلَة!' },

  paperSleep: { en: 'Which windows do we press, so that the whole house is dark? Mark them with a cross.', fr: 'Quelles fenêtres toucher pour que toute la maison soit dans le noir ? Marque-les d’une croix.', ar: 'أَيَّ النَّوَافِذِ نَضْغَطُ لِيُصْبِحَ الْبَيْتُ كُلُّهُ مُظْلِمًا؟ نَضَعُ عَلَيْهَا عَلَامَةَ ×.' },
  paperParty: { en: 'Which windows do we press, so that the whole house is bright? Mark them with a cross.', fr: 'Quelles fenêtres toucher pour que toute la maison soit éclairée ? Marque-les d’une croix.', ar: 'أَيَّ النَّوَافِذِ نَضْغَطُ لِيُصْبِحَ الْبَيْتُ كُلُّهُ مُضَاءً؟ نَضَعُ عَلَيْهَا عَلَامَةَ ×.' },
  paperBoth: { en: 'Which windows do we press? Under a moon all go dark, under a balloon all light up. Mark them with a cross.', fr: 'Quelles fenêtres toucher ? Sous une lune, tout s’éteint ; sous un ballon, tout s’allume. Marque-les d’une croix.', ar: 'أَيَّ النَّوَافِذِ نَضْغَط؟ تَحْتَ الْهِلَالِ تَنْطَفِئُ كُلُّهَا، وَتَحْتَ الْبَالُونِ تُضِيءُ كُلُّهَا. نَضَعُ عَلَيْهَا عَلَامَةَ ×.' },
  paperRule: { en: 'One press changes', fr: 'Un appui change', ar: 'اَلضَّغْطَةُ تُغَيِّر' },
  paperTry: { en: 'Room to try it out', fr: 'De la place pour essayer', ar: 'مَكَانٌ لِلتَّجْرِبَة' },
});

export const LIT = definePlural('lights.lit', {
  en: { one: '1 window is lit', other: '{count} windows are lit' },
  fr: { one: '{count} fenêtre allumée', other: '{count} fenêtres allumées' },
  ar: { zero: 'لَا نَافِذَةَ مُضَاءَة', one: 'نَافِذَةٌ وَاحِدَةٌ مُضَاءَة', two: 'نَافِذَتَانِ مُضَاءَتَان', few: '{count} نَوَافِذَ مُضَاءَة', many: '{count} نَافِذَةً مُضَاءَة', other: '{count} نَافِذَةٍ مُضَاءَة' },
});
export const PRESSES = definePlural('lights.presses', {
  en: { one: '1 press', other: '{count} presses' },
  fr: { one: '{count} appui', other: '{count} appuis' },
  ar: { zero: 'لَا ضَغَطَات', one: 'ضَغْطَةٌ وَاحِدَة', two: 'ضَغْطَتَان', few: '{count} ضَغَطَات', many: '{count} ضَغْطَةً', other: '{count} ضَغْطَة' },
});
/** Said when nobody could do it with fewer presses. */
export const FEWEST = definePlural('lights.fewest', {
  en: { one: 'Only 1 press! Nobody can do it with fewer.', other: 'Only {count} presses! Nobody can do it with fewer.' },
  fr: { one: '{count} seul appui ! Impossible de faire moins.', other: '{count} appuis seulement ! Impossible de faire moins.' },
  ar: {
    one: 'ضَغْطَةٌ وَاحِدَةٌ فَقَطْ! لَا يُمْكِنُ بِأَقَلّ.', two: 'ضَغْطَتَانِ فَقَطْ! لَا يُمْكِنُ بِأَقَلّ.', few: '{count} ضَغَطَاتٍ فَقَطْ! لَا يُمْكِنُ بِأَقَلّ.',
    many: '{count} ضَغْطَةً فَقَطْ! لَا يُمْكِنُ بِأَقَلّ.', other: '{count} ضَغْطَةٍ فَقَطْ! لَا يُمْكِنُ بِأَقَلّ.',
  },
});
/** Said when there is a shorter way. */
export const RIDDLE = definePlural('lights.riddle', {
  en: { one: 'A riddle for tomorrow: it works with 1 press.', other: 'A riddle for tomorrow: it works with {count} presses.' },
  fr: { one: 'Une devinette pour demain : ça marche en {count} appui.', other: 'Une devinette pour demain : ça marche en {count} appuis.' },
  ar: {
    one: 'أُحْجِيَّةٌ لِلْغَد: تَكْفِي ضَغْطَةٌ وَاحِدَة.', two: 'أُحْجِيَّةٌ لِلْغَد: تَكْفِي ضَغْطَتَان.', few: 'أُحْجِيَّةٌ لِلْغَد: تَكْفِي {count} ضَغَطَات.',
    many: 'أُحْجِيَّةٌ لِلْغَد: تَكْفِي {count} ضَغْطَة.', other: 'أُحْجِيَّةٌ لِلْغَد: تَكْفِي {count} ضَغْطَة.',
  },
});
