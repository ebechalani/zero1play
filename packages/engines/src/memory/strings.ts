import { defineStrings } from '@zero1/i18n';

/** What is heard, most of it only by children who use a screen reader. */
export const S = defineStrings('memory', {
  closed: { en: 'Card {n}, closed', fr: 'Carte {n}, face cachée', ar: 'اَلْبِطَاقَةُ {n}، مَقْلُوبَة' },
  open: { en: 'Card {n}, open', fr: 'Carte {n}, visible', ar: 'اَلْبِطَاقَةُ {n}، مَكْشُوفَة' },
  shows: { en: 'Card {n}, {name}', fr: 'Carte {n}, {name}', ar: 'اَلْبِطَاقَةُ {n}، {name}' },
  found: { en: '{card}, pair found', fr: '{card}, paire trouvée', ar: '{card}، زَوْجٌ مُكْتَمِل' },
  solution: { en: '{card}, pair {pair}', fr: '{card}, paire {pair}', ar: '{card}، اَلزَّوْجُ {pair}' },
  shadow: { en: 'shadow: {name}', fr: 'ombre : {name}', ar: 'ظِلّ: {name}' },
  word: { en: 'word: {name}', fr: 'mot : {name}', ar: 'كَلِمَة: {name}' },
  letter: { en: 'big letter {name}', fr: 'majuscule {name}', ar: 'حَرْف: {name}' },
  form: { en: 'small letter {name}', fr: 'minuscule {name}', ar: 'شَكْلُ الْحَرْف: {name}' },
  sound: { en: 'sound: {name}', fr: 'son : {name}', ar: 'صَوْت: {name}' },
  count: { en: '{name}: {n}', fr: '{name} : {n}', ar: '{name}: {n}' },
  balls: { en: 'balls', fr: 'balles', ar: 'كُرَات' },
  plus: { en: '{a} plus {b}', fr: '{a} plus {b}', ar: '{a} زَائِد {b}' },
  minus: { en: '{a} minus {b}', fr: '{a} moins {b}', ar: '{a} نَاقِص {b}' },
  times: { en: '{a} times {b}', fr: '{a} fois {b}', ar: '{a} ضَرْب {b}' },
  divide: { en: '{a} divided by {b}', fr: '{a} divisé par {b}', ar: '{a} تَقْسِيم {b}' },

  keys: { en: 'piano', fr: 'piano', ar: 'بِيَانُو' },
  xylophone: { en: 'xylophone', fr: 'xylophone', ar: 'إِكْسِيلُوفُون' },
  flute: { en: 'flute', fr: 'flûte', ar: 'نَاي' },
  trumpet: { en: 'trumpet', fr: 'trompette', ar: 'بُوق' },
  harp: { en: 'harp', fr: 'harpe', ar: 'قِيثَارَة' },
  handdrum: { en: 'drum', fr: 'tambour', ar: 'طَبْل' },
  low: { en: 'low', fr: 'grave', ar: 'مُنْخَفِض' },
  middle: { en: 'middle', fr: 'moyen', ar: 'مُتَوَسِّط' },
  high: { en: 'high', fr: 'aigu', ar: 'مُرْتَفِع' },

  look: { en: 'All the cards are open. Take a good look.', fr: 'Toutes les cartes sont visibles. Regarde bien.', ar: 'كُلُّ الْبِطَاقَاتِ مَكْشُوفَة. نَنْظُرُ إِلَيْهَا جَيِّدًا.' },
  begin: { en: 'The cards are closed now. Find the pairs.', fr: 'Les cartes sont maintenant face cachée. Cherche les paires.', ar: 'اَلْبِطَاقَاتُ مَقْلُوبَةٌ الْآن. نَجْمَعُ كُلَّ بِطَاقَتَيْنِ مُتَنَاسِبَتَيْن.' },
  pair: { en: '{card}. A pair!', fr: '{card}. Une paire !', ar: '{card}. زَوْجٌ مُكْتَمِل!' },
  different: { en: '{card}. Two different cards.', fr: '{card}. Deux cartes différentes.', ar: '{card}. بِطَاقَتَانِ مُخْتَلِفَتَان.' },
  turnOf: { en: 'Next: {name}', fr: 'À qui le tour ? {name}', ar: 'اَلدَّوْرُ الْآن: {name}' },
  won: { en: 'You found more pairs. Well played!', fr: 'Tu as trouvé plus de paires. Bien joué !', ar: 'وَجَدْنَا أَزْوَاجًا أَكْثَر. أَحْسَنَّا!' },
  among: { en: 'Look among these cards: {cards}.', fr: 'Cherche parmi ces cartes : {cards}.', ar: 'نَبْحَثُ بَيْنَ هٰذِهِ الْبِطَاقَات: {cards}.' },
});

/** On paper the cards are cut out, and the game is played at the table. */
export const PAPER = defineStrings('memory.paper', {
  same: {
    en: 'Cut out the cards, mix them and lay them face down. Turn over two at a time and find the pictures that are the same.',
    fr: 'Découpe les cartes, mélange-les et pose-les face cachée. Retourne deux cartes à la fois et retrouve les images identiques.',
    ar: 'نَقُصُّ الْبِطَاقَاتِ وَنَخْلِطُهَا، ثُمَّ نَضَعُهَا مَقْلُوبَة. نَكْشِفُ بِطَاقَتَيْنِ فِي كُلِّ مَرَّةٍ، وَنَبْحَثُ عَنِ الصُّوَرِ الْمُتَشَابِهَة.',
  },
  shadow: {
    en: 'Cut out the cards, mix them and lay them face down. Turn over two at a time and find each picture and its shadow.',
    fr: 'Découpe les cartes, mélange-les et pose-les face cachée. Retourne deux cartes à la fois et retrouve chaque image et son ombre.',
    ar: 'نَقُصُّ الْبِطَاقَاتِ وَنَخْلِطُهَا، ثُمَّ نَضَعُهَا مَقْلُوبَة. نَكْشِفُ بِطَاقَتَيْنِ فِي كُلِّ مَرَّةٍ، وَنَبْحَثُ عَنْ كُلِّ صُورَةٍ وَظِلِّهَا.',
  },
  word: {
    en: 'Cut out the cards, mix them and lay them face down. Turn over two at a time and find each picture and its word.',
    fr: 'Découpe les cartes, mélange-les et pose-les face cachée. Retourne deux cartes à la fois et retrouve chaque image et son mot.',
    ar: 'نَقُصُّ الْبِطَاقَاتِ وَنَخْلِطُهَا، ثُمَّ نَضَعُهَا مَقْلُوبَة. نَكْشِفُ بِطَاقَتَيْنِ فِي كُلِّ مَرَّةٍ، وَنَبْحَثُ عَنْ كُلِّ صُورَةٍ وَكَلِمَتِهَا.',
  },
  case: {
    en: 'Cut out the cards, mix them and lay them face down. Turn over two at a time and find each big letter and its small letter.',
    fr: 'Découpe les cartes, mélange-les et pose-les face cachée. Retourne deux cartes à la fois et retrouve chaque majuscule et sa minuscule.',
    ar: 'نَقُصُّ الْبِطَاقَاتِ وَنَخْلِطُهَا، ثُمَّ نَضَعُهَا مَقْلُوبَة. نَكْشِفُ بِطَاقَتَيْنِ فِي كُلِّ مَرَّةٍ، وَنَبْحَثُ عَنْ كُلِّ حَرْفٍ وَشَكْلِهِ فِي الْكَلِمَة.',
  },
  quantity: {
    en: 'Cut out the cards, mix them and lay them face down. Turn over two at a time and find each number and as many things.',
    fr: 'Découpe les cartes, mélange-les et pose-les face cachée. Retourne deux cartes à la fois et retrouve chaque nombre et autant de choses.',
    ar: 'نَقُصُّ الْبِطَاقَاتِ وَنَخْلِطُهَا، ثُمَّ نَضَعُهَا مَقْلُوبَة. نَكْشِفُ بِطَاقَتَيْنِ فِي كُلِّ مَرَّةٍ، وَنَبْحَثُ عَنْ كُلِّ عَدَدٍ وَعَنْ أَشْيَاءَ بِعَدَدِه.',
  },
  sum: {
    en: 'Cut out the cards, mix them and lay them face down. Turn over two at a time and find each sum and its result.',
    fr: 'Découpe les cartes, mélange-les et pose-les face cachée. Retourne deux cartes à la fois et retrouve chaque calcul et son résultat.',
    ar: 'نَقُصُّ الْبِطَاقَاتِ وَنَخْلِطُهَا، ثُمَّ نَضَعُهَا مَقْلُوبَة. نَكْشِفُ بِطَاقَتَيْنِ فِي كُلِّ مَرَّةٍ، وَنَبْحَثُ عَنْ كُلِّ عَمَلِيَّةٍ وَنَاتِجِهَا.',
  },
  answers: { en: 'Cards with the same number belong together.', fr: 'Les cartes qui portent le même numéro vont ensemble.', ar: 'اَلْبِطَاقَتَانِ اللَّتَانِ تَحْمِلَانِ الرَّقْمَ نَفْسَهُ زَوْجٌ وَاحِد.' },
});
