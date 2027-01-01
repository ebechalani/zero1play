import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('codes', {
  /* What each kind of writing is for. */
  fingers: { en: 'Fingers can read this.', fr: 'Les doigts savent lire ceci.', ar: 'الْأَصَابِعُ تَقْرَأُ هٰذَا.' },

  /* What is to be done, as short as possible. */
  whichLetter: { en: 'Which letter is it?', fr: 'Quelle lettre est-ce ?', ar: 'مَا هٰذَا الْحَرْف؟' },
  whichWord: { en: 'Which word is it?', fr: 'Quel mot est-ce ?', ar: 'مَا هٰذِهِ الْكَلِمَة؟' },
  whichNumber: { en: 'Which number is it?', fr: 'Quel nombre est-ce ?', ar: 'مَا هٰذَا الْعَدَد؟' },

  table: { en: 'Show the table', fr: 'Voir le tableau', ar: 'رُؤْيَةُ الْجَدْوَل' },
  closeTable: { en: 'Close the table', fr: 'Fermer le tableau', ar: 'إِغْلَاقُ الْجَدْوَل' },
  /** Braille is written from left to right in Arabic too. */
  direction: { en: 'From left to right.', fr: 'De gauche à droite.', ar: 'مِنَ الْيَسَارِ إِلَى الْيَمِين.' },

  /* Morse code. */
  replay: { en: 'Hear it again', fr: 'Réécouter', ar: 'لِنَسْمَعْ مَرَّةً أُخْرَى' },
  key: { en: 'Telegraph key. Hold it short or long.', fr: 'Manipulateur : un appui court ou long.', ar: 'مِفْتَاحُ التِّلِغْرَاف: ضَغْطَةٌ قَصِيرَةٌ أَوْ طَوِيلَة.' },
  short: { en: 'short', fr: 'court', ar: 'قَصِير' },
  long: { en: 'long', fr: 'long', ar: 'طَوِيل' },

  /* Numbers. */
  soFar: { en: 'So far: {n}', fr: 'Pour l’instant : {n}', ar: 'حَتَّى الْآن: {n}' },
  erase: { en: 'Erase', fr: 'Effacer', ar: 'مَسْح' },
  row: { en: 'The row of stones', fr: 'La rangée de pierres', ar: 'صَفُّ الْأَحْجَار' },
  howToStones: { en: 'Press Enter to put this stone at the end of the row.', fr: 'Appuie sur Entrée pour poser cette pierre au bout de la rangée.', ar: 'نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ لِنَضَعَ الْحَجَرَ فِي آخِرِ الصَّفّ.' },
  before: { en: '{small} before {big}: that makes {n}.', fr: '{small} devant {big} : ça fait {n}.', ar: '{small} قَبْلَ {big}: هٰذَا يُسَاوِي {n}.' },
  bigFirst: { en: 'The big stones come first.', fr: 'Les grandes pierres d’abord.', ar: 'الْأَحْجَارُ الْكَبِيرَةُ أَوَّلًا.' },
  /* A sum in words, for help and for the shown solution. */
  plus: { en: 'plus', fr: 'plus', ar: 'زَائِد' },
  makes: { en: '{sum} makes {n}.', fr: '{sum} égale {n}.', ar: '{sum} يُسَاوِي {n}.' },
  whatMakes: { en: 'What does {sum} make?', fr: 'Combien font {sum} ?', ar: 'كَمْ يُسَاوِي {sum}؟' },
  tooBright: { en: 'That is too much light. Which lamp can go out?', fr: 'Il y a trop de lumière. Quelle lampe peut s’éteindre ?', ar: 'الضَّوْءُ أَكْثَرُ مِمَّا نُرِيدُ. أَيُّ مِصْبَاحٍ نُطْفِئُ؟' },
  tooMuch: { en: '{n} is too much here.', fr: '{n}, c’est trop ici.', ar: '{n} أَكْثَرُ مِمَّا نَحْتَاجُ هُنَا.' },

  /* Only heard, by children who use a screen reader. */
  dot: { en: 'Dot {n}', fr: 'Point {n}', ar: 'النُّقْطَةُ {n}' },
  dots: { en: 'Dots {list}', fr: 'Points {list}', ar: 'النِّقَاط {list}' },
  raised: { en: '{name}, raised', fr: '{name}, en relief', ar: '{name}، بَارِزَة' },
  lamp: { en: 'Lamp {n}', fr: 'Lampe {n}', ar: 'الْمِصْبَاحُ {n}' },
  lamps: { en: 'Lamps', fr: 'Lampes', ar: 'الْمَصَابِيح' },
  goal: { en: 'We need {n}.', fr: 'Il faut {n}.', ar: 'نَحْتَاجُ إِلَى {n}.' },
  right: { en: 'Yes: {name}', fr: 'Oui : {name}', ar: 'نَعَم: {name}' },
  notThis: { en: 'Not {name}', fr: 'Pas {name}', ar: 'لَيْسَ {name}' },
  shown: { en: 'The answer: {name}', fr: 'La réponse : {name}', ar: 'الْجَوَاب: {name}' },
});

/** What to do with a pencil. */
export const PAPER = defineStrings('codes.paper', {
  read: { en: 'Which letters are these? Write them below. The table helps.', fr: 'Quelles sont ces lettres ? Écris-les en dessous. Le tableau t’aide.', ar: 'مَا هٰذِهِ الْحُرُوف؟ نَكْتُبُهَا تَحْتَهَا. الْجَدْوَلُ يُسَاعِدُنَا.' },
  braille: { en: 'Colour the dots that make these letters. The table helps.', fr: 'Colorie les points qui forment ces lettres. Le tableau t’aide.', ar: 'نُلَوِّنُ النِّقَاطَ الَّتِي تَرْسُمُ هٰذِهِ الْحُرُوف. الْجَدْوَلُ يُسَاعِدُنَا.' },
  morse: { en: 'Write these letters with dots and lines. The table helps.', fr: 'Écris ces lettres avec des points et des traits. Le tableau t’aide.', ar: 'نَكْتُبُ هٰذِهِ الْحُرُوفَ بِالنِّقَاطِ وَالْخُطُوط. الْجَدْوَلُ يُسَاعِدُنَا.' },
  mixed: { en: 'Read what is written in signs, and write the letters in signs. The table helps.', fr: 'Lis ce qui est écrit en signes, et écris les lettres en signes. Le tableau t’aide.', ar: 'نَقْرَأُ الْمَكْتُوبَ بِالرُّمُوز، وَنَكْتُبُ الْحُرُوفَ بِالرُّمُوز. الْجَدْوَلُ يُسَاعِدُنَا.' },
  roman: { en: 'Write the missing numbers: our way or the Roman way.', fr: 'Écris les nombres qui manquent : à notre façon ou à la romaine.', ar: 'نَكْتُبُ الْأَعْدَادَ النَّاقِصَة: بِطَرِيقَتِنَا أَوْ عَلَى طَرِيقَةِ الرُّومَان.' },
  light: { en: 'Colour the lamps that make the number together.', fr: 'Colorie les lampes qui font le nombre ensemble.', ar: 'نُلَوِّنُ الْمَصَابِيحَ الَّتِي يُسَاوِي مَجْمُوعُهَا الْعَدَد.' },
  lamps: { en: 'Colour the lamps for the number, or add up the bright lamps.', fr: 'Colorie les lampes pour faire le nombre, ou additionne les lampes allumées.', ar: 'نُلَوِّنُ الْمَصَابِيحَ لِنَحْصُلَ عَلَى الْعَدَد، أَوْ نَجْمَعُ الْمَصَابِيحَ الْمُضِيئَة.' },
});
