import { definePlural, defineStrings } from '@zero1/i18n';

export const S = defineStrings('shop', {
  /* Said at the beginning of a round, and written on the counter. */
  one: { en: 'What can we buy?', fr: 'Que peut-on acheter ?', ar: 'مَاذَا نَسْتَطِيعُ أَنْ نَشْتَرِي؟' },
  total: { en: 'How much is it together?', fr: 'Combien ça fait en tout ?', ar: 'كَمِ الثَّمَنُ كُلُّهُ؟' },
  spend: { en: 'Let’s spend all the money!', fr: 'Dépensons tout l’argent !', ar: 'لِنَصْرِفْ كُلَّ النُّقُود!' },

  /* Said while children play. */
  tooMuch: { en: 'That is too much.', fr: 'C’est trop.', ar: 'هٰذَا كَثِير.' },
  tooDear: { en: 'That costs more than we have.', fr: 'Ça coûte plus que ce qu’on a.', ar: 'ثَمَنُهُ أَكْثَرُ مِمَّا مَعَنَا.' },
  more: { en: 'There is still something missing.', fr: 'Il en manque encore.', ar: 'مَا زَالَ يَنْقُصُ شَيْء.' },
  less: { en: 'That is too much. Take something back.', fr: 'C’est trop. Reprends quelque chose.', ar: 'هٰذَا كَثِير. نَأْخُذُ شَيْئًا مِنْهُ.' },
  thanks: { en: 'Exactly right. Thank you!', fr: 'Le compte est bon. Merci !', ar: 'اَلْحِسَابُ صَحِيح. شُكْرًا!' },
  few: { en: 'Exactly right, with as few coins as possible!', fr: 'Le compte est bon, avec le moins de pièces possible !', ar: 'اَلْحِسَابُ صَحِيح، وَبِأَقَلِّ عَدَدٍ مِنَ الْقِطَع!' },
  fewer: { en: 'Exactly right! Look, this works with fewer pieces, too.', fr: 'Le compte est bon ! Regarde, ça marche aussi avec moins de pièces.', ar: 'اَلْحِسَابُ صَحِيح! وَيُمْكِنُ أَيْضًا بِقِطَعٍ أَقَلَّ.' },
  bell: { en: 'Ready: ring the bell', fr: 'C’est prêt : sonner la cloche', ar: 'اِنْتَهَيْنَا: نَدُقُّ الْجَرَس' },

  /* Only heard, by children who use a screen reader. */
  tray: { en: 'The tray', fr: 'Le plateau', ar: 'اَلصِّينِيَّة' },
  basket: { en: 'The basket', fr: 'Le panier', ar: 'اَلسَّلَّة' },
  purse: { en: 'The purse', fr: 'Le porte-monnaie', ar: 'اَلْمِحْفَظَة' },
  till: { en: 'The till', fr: 'La caisse', ar: 'صُنْدُوقُ النُّقُود' },
  shelf: { en: 'The shelf', fr: 'L’étagère', ar: 'اَلرَّفّ' },
  coin: { en: 'Coin: {value}', fr: 'Pièce : {value}', ar: 'قِطْعَةٌ نَقْدِيَّة: {value}' },
  note: { en: 'Note: {value}', fr: 'Billet : {value}', ar: 'وَرَقَةٌ نَقْدِيَّة: {value}' },
  good: { en: '{name}, {price}', fr: '{name}, {price}', ar: '{name}، {price}' },
  thing: { en: 'Thing', fr: 'Objet', ar: 'شَيْء' },
  howToMoney: {
    en: 'Press Enter to put it on the tray. On the tray, Enter takes it back.',
    fr: 'Appuie sur Entrée pour le mettre sur le plateau. Sur le plateau, Entrée le reprend.',
    ar: 'نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ لِنَضَعَهَا عَلَى الصِّينِيَّة. وَإِذَا كَانَتْ عَلَيْهَا، نَضْغَطُهُ لِنَسْتَعِيدَهَا.',
  },
  howToGoods: {
    en: 'Press Enter to put it into the basket. In the basket, Enter takes it out again.',
    fr: 'Appuie sur Entrée pour le mettre dans le panier. Dans le panier, Entrée l’en ressort.',
    ar: 'نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ لِنَضَعَهُ فِي السَّلَّة. وَإِذَا كَانَ فِي السَّلَّةِ، نَضْغَطُهُ لِنُخْرِجَهُ مِنْهَا.',
  },
  price: { en: 'It costs {price}.', fr: 'Ça coûte {price}.', ar: 'اَلثَّمَن: {price}.' },
  paid: { en: 'Our friend has paid {paid}.', fr: 'Notre ami a payé {paid}.', ar: 'دَفَعَ صَدِيقُنَا {paid}.' },
  have: { en: 'In the purse: {paid}.', fr: 'Dans le porte-monnaie : {paid}.', ar: 'فِي الْمِحْفَظَة: {paid}.' },
  so: { en: 'So far: {sum}', fr: 'Pour l’instant : {sum}', ar: 'حَتَّى الْآن: {sum}' },
  pieces: { en: 'On the tray: {n}', fr: 'Sur le plateau : {n}', ar: 'عَلَى الصِّينِيَّة: {n}' },
  star: { en: 'A star for as few coins as possible', fr: 'Une étoile pour le moins de pièces possible', ar: 'نَجْمَةٌ لِأَقَلِّ عَدَدٍ مِنَ الْقِطَع' },

  /* Two parts of an amount: 2 euros and 50 cents. */
  both: { en: '{units} and {cents}', fr: '{units} et {cents}', ar: '{units} وَ {cents}' },
});

/** Amounts as they are said. */
export const WORDS = {
  euro: definePlural('shop.euro', {
    en: { one: '{count} euro', other: '{count} euros' },
    fr: { one: '{count} euro', other: '{count} euros' },
    ar: { one: 'يُورُو وَاحِد', other: '{count} يُورُو' },
  }),
  dollar: definePlural('shop.dollar', {
    en: { one: '{count} dollar', other: '{count} dollars' },
    fr: { one: '{count} dollar', other: '{count} dollars' },
    ar: { one: 'دُولَارٌ وَاحِد', two: 'دُولَارَان', few: '{count} دُولَارَات', many: '{count} دُولَارًا', other: '{count} دُولَار' },
  }),
  cent: definePlural('shop.cent', {
    en: { one: '{count} cent', other: '{count} cents' },
    fr: { one: '{count} centime', other: '{count} centimes' },
    ar: { one: 'سِنْتٌ وَاحِد', two: 'سِنْتَان', few: '{count} سِنْتَات', many: '{count} سِنْتًا', other: '{count} سِنْت' },
  }),
  /** Counts thousands. */
  lira: definePlural('shop.lira', {
    en: { other: '{count} thousand pounds' },
    fr: { other: '{count} mille livres' },
    ar: { one: 'أَلْفُ لِيرَة', two: 'أَلْفَا لِيرَة', few: '{count} آلَافِ لِيرَة', many: '{count} أَلْفَ لِيرَة', other: '{count} أَلْفِ لِيرَة' },
  }),
};

/** What to do with a pencil. */
export const PAPER = defineStrings('shop.paper', {
  pay: { en: 'Circle the coins and notes that make the price.', fr: 'Entoure les pièces et les billets qui font le prix exact.', ar: 'نُحَوِّطُ الْقِطَعَ وَالْأَوْرَاقَ النَّقْدِيَّةَ الَّتِي تُسَاوِي الثَّمَن.' },
  change: { en: 'How much change is there? Count on from the price and write it in the box.', fr: 'Quelle monnaie faut-il rendre ? Compte à partir du prix et écris-la dans la case.', ar: 'كَمِ الْبَاقِي؟ نَعُدُّ مِنَ الثَّمَنِ صُعُودًا وَنَكْتُبُهُ فِي الْمُرَبَّع.' },
  basket: { en: 'Look at the prices. Circle, or write the sum in the box.', fr: 'Regarde les prix. Entoure, ou écris la somme dans la case.', ar: 'نَنْظُرُ إِلَى الْأَسْعَار. نُحَوِّطُ، أَوْ نَكْتُبُ الْمَجْمُوعَ فِي الْمُرَبَّع.' },
  one: { en: 'What can we buy?', fr: 'Que peut-on acheter ?', ar: 'مَاذَا نَشْتَرِي؟' },
  spend: { en: 'Which things cost exactly this much together?', fr: 'Quels articles coûtent ensemble exactement cette somme ?', ar: 'أَيُّ الْأَشْيَاءِ ثَمَنُهَا مَعًا هٰذَا الْمَبْلَغُ تَمَامًا؟' },
});
