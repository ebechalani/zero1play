import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('order', {
  howTo: { en: 'Press Enter to put this card in the next free place.', fr: 'Appuie sur Entrée pour mettre cette carte à la prochaine place libre.', ar: 'نَضْغَطُ عَلَى زِرِّ الْإِدْخَالِ لِنَضَعَ الْبِطَاقَةَ فِي الْمَكَانِ التَّالِي.' },
  row: { en: 'The row', fr: 'La rangée', ar: 'الصَّفّ' },
  cards: { en: 'Cards', fr: 'Cartes', ar: 'الْبِطَاقَات' },
  place: { en: 'Place {n}', fr: 'Place {n}', ar: 'الْمَكَانُ رَقْمُ {n}' },
  placeOf: { en: 'Place {n}: {name}', fr: 'Place {n} : {name}', ar: 'الْمَكَانُ رَقْمُ {n}: {name}' },
  picture: { en: 'Picture: {name}', fr: 'Image : {name}', ar: 'صُورَة: {name}' },
  lookAgain: { en: 'Look again: {name}', fr: 'Regarde encore : {name}', ar: 'لِنَنْظُرْ مَرَّةً أُخْرَى: {name}' },
  next: { en: 'Next comes: {name}', fr: 'Ensuite vient : {name}', ar: 'التَّالِي: {name}' },
  smallest: { en: 'Which number is the smallest?', fr: 'Quel est le plus petit nombre ?', ar: 'مَا هُوَ أَصْغَرُ عَدَدٍ؟' },
  largest: { en: 'Which number is the largest?', fr: 'Quel est le plus grand nombre ?', ar: 'مَا هُوَ أَكْبَرُ عَدَدٍ؟' },
  larger: { en: 'Which number comes next, after {name}?', fr: 'Quel nombre vient ensuite, après {name} ?', ar: 'أَيُّ عَدَدٍ يَأْتِي بَعْدَ {name}؟' },
  alphabet: { en: 'Which one comes first in the alphabet?', fr: 'Qu’est-ce qui vient en premier dans l’alphabet ?', ar: 'مَاذَا يَأْتِي أَوَّلًا فِي حُرُوفِ الْهِجَاءِ؟' },
  after: { en: 'Which one comes next, after {name}?', fr: 'Qu’est-ce qui vient ensuite, après {name} ?', ar: 'مَاذَا يَأْتِي بَعْدَ {name}؟' },
  begins: { en: 'How does the story begin?', fr: 'Comment l’histoire commence-t-elle ?', ar: 'كَيْفَ تَبْدَأُ الْقِصَّةُ؟' },
  goesOn: { en: '{name} And then?', fr: '{name} Et ensuite ?', ar: '{name} ثُمَّ مَاذَا؟' },
  earliest: { en: 'What happened first?', fr: 'Qu’est-ce qui s’est passé en premier ?', ar: 'مَاذَا حَدَثَ أَوَّلًا؟' },
  later: { en: 'What happened after that?', fr: 'Qu’est-ce qui s’est passé après ?', ar: 'مَاذَا حَدَثَ بَعْدَ ذٰلِكَ؟' },
  firstWord: { en: 'Which word comes first?', fr: 'Quel mot vient en premier ?', ar: 'أَيُّ كَلِمَةٍ تَأْتِي أَوَّلًا؟' },
  line: { en: 'The sentence', fr: 'La phrase', ar: 'الْجُمْلَة' },
  listen: { en: 'Touch a picture to hear about it.', fr: 'Touche une image pour l’écouter.', ar: 'نَلْمِسُ صُورَةً لِنَسْمَعَ قِصَّتَهَا.' },
  film: { en: 'The story as a film', fr: 'L’histoire en film', ar: 'الْقِصَّةُ فِي فِيلْمٍ' },
  onward: { en: 'Next picture', fr: 'Image suivante', ar: 'الصُّورَةُ التَّالِيَة' },
});

/** How years are written. */
export const YEARS = defineStrings('order.years', {
  longAgo: { en: 'Long ago', fr: 'Jadis', ar: 'قَدِيمًا' },
  about: { en: 'About {year}', fr: 'Vers {year}', ar: 'نَحْوَ {year}' },
  before: { en: '{year} BC', fr: '−{year}', ar: '{year} ق.م' },
});

/** What to do with a pencil or scissors. */
export const PAPER = defineStrings('order.paper', {
  numbersUp: { en: 'Write the numbers in the wagons, from small to large.', fr: 'Écris les nombres dans les wagons, du plus petit au plus grand.', ar: 'نَكْتُبُ الْأَعْدَادَ فِي الْعَرَبَاتِ مِنَ الْأَصْغَرِ إِلَى الْأَكْبَر.' },
  numbersDown: { en: 'Write the numbers in the wagons, from large to small.', fr: 'Écris les nombres dans les wagons, du plus grand au plus petit.', ar: 'نَكْتُبُ الْأَعْدَادَ فِي الْعَرَبَاتِ مِنَ الْأَكْبَرِ إِلَى الْأَصْغَر.' },
  numbersBoth: { en: 'Write the numbers in the wagons. The small and the big circle show the direction.', fr: 'Écris les nombres dans les wagons. Le petit et le grand rond montrent le sens.', ar: 'نَكْتُبُ الْأَعْدَادَ فِي الْعَرَبَاتِ. الدَّائِرَةُ الصَّغِيرَةُ وَالْكَبِيرَةُ تُبَيِّنَانِ الِاتِّجَاه.' },
  letters: { en: 'Write the letters in the order of the alphabet.', fr: 'Écris les lettres dans l’ordre de l’alphabet.', ar: 'نَكْتُبُ الْحُرُوفَ بِتَرْتِيبِ حُرُوفِ الْهِجَاء.' },
  words: { en: 'Write the words in the order of the alphabet.', fr: 'Écris les mots dans l’ordre de l’alphabet.', ar: 'نَكْتُبُ الْكَلِمَاتِ بِتَرْتِيبِ حُرُوفِ الْهِجَاء.' },
  sentence: { en: 'Put the words in order and write the sentence.', fr: 'Mets les mots dans l’ordre et écris la phrase.', ar: 'نُرَتِّبُ الْكَلِمَاتِ وَنَكْتُبُ الْجُمْلَة.' },
  story: { en: 'What comes first? Number the pictures.', fr: 'Qu’est-ce qui vient d’abord ? Numérote les images.', ar: 'مَاذَا يَأْتِي أَوَّلًا؟ نُرَقِّمُ الصُّوَر.' },
  history: { en: 'Cut out the cards and put them in the order of time.', fr: 'Découpe les cartes et range-les dans l’ordre du temps.', ar: 'نَقُصُّ الْبِطَاقَاتِ وَنُرَتِّبُهَا بِحَسَبِ الزَّمَن.' },
});
