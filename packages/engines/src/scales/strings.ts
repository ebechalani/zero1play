import { definePlural, defineStrings } from '@zero1/i18n';

export const S = defineStrings('scales', {
  /* Said while children play. */
  balanced: { en: 'In balance!', fr: 'En équilibre !', ar: 'تَوَازَنَ الْمِيزَان!' },
  howHeavy: { en: 'In balance! So how heavy is the parcel?', fr: 'En équilibre ! Alors, combien pèse le colis ?', ar: 'تَوَازَنَ الْمِيزَان! فَكَمْ يَزِنُ الطَّرْد؟' },
  tooHeavy: { en: 'Oh, now it is too heavy!', fr: 'Oh, maintenant c’est trop lourd !', ar: 'أُوه، صَارَ ثَقِيلًا جِدًّا!' },
  missing: { en: 'Look: so much is still missing here.', fr: 'Regarde : il manque encore ça ici.', ar: 'لِنَنْظُرْ: مَا زَالَ يَنْقُصُ هُنَا هٰذَا الْمِقْدَار.' },
  tooMuch: { en: 'Look: there is so much too much here.', fr: 'Regarde : ici, il y a ça en trop.', ar: 'لِنَنْظُرْ: هُنَا زِيَادَةٌ بِهٰذَا الْمِقْدَار.' },
  parcelIs: { en: 'The parcel weighs {weight}.', fr: 'Le colis pèse {weight}.', ar: 'وَزْنُ الطَّرْد: {weight}.' },

  /* Only heard, by children who use a screen reader. */
  leftPan: { en: 'The left pan', fr: 'Le plateau de gauche', ar: 'اَلْكِفَّةُ الْيُسْرَى' },
  rightPan: { en: 'The right pan', fr: 'Le plateau de droite', ar: 'اَلْكِفَّةُ الْيُمْنَى' },
  box: { en: 'The box', fr: 'La boîte', ar: 'اَلصُّنْدُوق' },
  weight: { en: 'Weight: {weight}', fr: 'Poids : {weight}', ar: 'وَزْن: {weight}' },
  parcel: { en: 'The parcel', fr: 'Le colis', ar: 'اَلطَّرْد' },
  thing: { en: 'Thing', fr: 'Objet', ar: 'شَيْء' },
  scales: { en: 'Push the scales', fr: 'Faire bouger la balance', ar: 'نُحَرِّكُ الْمِيزَان' },
  labels: { en: 'Which label is right for the parcel?', fr: 'Quelle étiquette va sur le colis ?', ar: 'أَيُّ مُلْصَقٍ يُنَاسِبُ الطَّرْد؟' },
  fact: { en: 'These weigh the same: {one}, and {count} of these: {of}', fr: 'Cela pèse pareil : {one}, et {count} de ceux-ci : {of}', ar: 'هٰذَانِ مُتَسَاوِيَانِ فِي الْوَزْن: {one}، وَ {count} مِنْ: {of}' },
  state: { en: 'Left: {left}. Right: {right}. {heavier}', fr: 'À gauche : {left}. À droite : {right}. {heavier}', ar: 'فِي الْيَسَار: {left}. فِي الْيَمِين: {right}. {heavier}' },
  leftHeavier: { en: 'The left side is heavier.', fr: 'Le côté gauche est plus lourd.', ar: 'اَلْجِهَةُ الْيُسْرَى أَثْقَل.' },
  rightHeavier: { en: 'The right side is heavier.', fr: 'Le côté droit est plus lourd.', ar: 'اَلْجِهَةُ الْيُمْنَى أَثْقَل.' },
  empty: { en: 'nothing', fr: 'rien', ar: 'لَا شَيْء' },
  howTo: {
    en: 'Press Enter to put it on the scales. On the scales, Enter takes it off again.',
    fr: 'Appuie sur Entrée pour le poser sur la balance. Sur la balance, Entrée le retire.',
    ar: 'نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ لِنَضَعَهُ عَلَى الْمِيزَان. وَإِذَا كَانَ عَلَى الْمِيزَانِ، نَضْغَطُهُ لِنَرْفَعَهُ.',
  },
  both: { en: '{large} and {small}', fr: '{large} et {small}', ar: '{large} وَ {small}' },
});

/** What stands behind a number. */
export const SIGNS = defineStrings('scales.unit', {
  kg: { en: 'kg', fr: 'kg', ar: 'كغ' },
  g: { en: 'g', fr: 'g', ar: 'غ' },
  lb: { en: 'lb', fr: 'lb', ar: 'بَاوُنْد' },
  oz: { en: 'oz', fr: 'oz', ar: 'أُونْصَة' },
});

/** Amounts as they are said. */
export const WORDS = {
  kg: definePlural('scales.kg', {
    en: { one: '{count} kilogram', other: '{count} kilograms' },
    fr: { one: '{count} kilogramme', other: '{count} kilogrammes' },
    ar: { one: 'كِيلُوغِرَامٌ وَاحِد', two: 'كِيلُوغِرَامَان', few: '{count} كِيلُوغِرَامَات', many: '{count} كِيلُوغِرَامًا', other: '{count} كِيلُوغِرَام' },
  }),
  g: definePlural('scales.g', {
    en: { one: '{count} gram', other: '{count} grams' },
    fr: { one: '{count} gramme', other: '{count} grammes' },
    ar: { one: 'غِرَامٌ وَاحِد', two: 'غِرَامَان', few: '{count} غِرَامَات', many: '{count} غِرَامًا', other: '{count} غِرَام' },
  }),
  lb: definePlural('scales.lb', {
    en: { one: '{count} pound', other: '{count} pounds' },
    fr: { one: '{count} livre', other: '{count} livres' },
    ar: { one: 'بَاوُنْدٌ وَاحِد', two: 'بَاوُنْدَان', few: '{count} بَاوُنْدَات', many: '{count} بَاوُنْدًا', other: '{count} بَاوُنْد' },
  }),
  oz: definePlural('scales.oz', {
    en: { one: '{count} ounce', other: '{count} ounces' },
    fr: { one: '{count} once', other: '{count} onces' },
    ar: { one: 'أُونْصَةٌ وَاحِدَة', two: 'أُونْصَتَان', few: '{count} أُونْصَات', many: '{count} أُونْصَةً', other: '{count} أُونْصَة' },
  }),
};

/** What to do with a pencil. */
export const PAPER = defineStrings('scales.paper', {
  things: { en: 'Draw what is missing, so that both sides weigh the same.', fr: 'Dessine ce qui manque pour que les deux côtés pèsent pareil.', ar: 'نَرْسُمُ مَا يَنْقُصُ حَتَّى تَتَسَاوَى الْكِفَّتَانِ فِي الْوَزْن.' },
  numbers: { en: 'Draw the missing weights. Then write the sum.', fr: 'Dessine les poids qui manquent. Puis écris le calcul.', ar: 'نَرْسُمُ الْأَوْزَانَ النَّاقِصَة، ثُمَّ نَكْتُبُ الْعَمَلِيَّة.' },
  weigh: { en: 'The scales are in balance. How heavy is the parcel?', fr: 'La balance est en équilibre. Combien pèse le colis ?', ar: 'اَلْمِيزَانُ مُتَوَازِن. كَمْ يَزِنُ الطَّرْد؟' },
  only: { en: 'Draw only:', fr: 'Dessine seulement :', ar: 'نَرْسُمُ فَقَطْ:' },
  choose: { en: 'These weights are in the box:', fr: 'Voici les poids de la boîte :', ar: 'هٰذِهِ هِيَ الْأَوْزَانُ فِي الصُّنْدُوق:' },
});
