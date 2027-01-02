import { defineStrings } from '@zero1/i18n';

/**
 * Every place in words. They are written out one by one, because French and Arabic join the small
 * word and the thing: "à côté du lit", "à côté de l’armoire".
 */
export const PLACES = defineStrings('where.places', {
  'table-on': { en: 'on the table', fr: 'sur la table', ar: 'عَلَى الطَّاوِلَة' },
  'table-under': { en: 'under the table', fr: 'sous la table', ar: 'تَحْتَ الطَّاوِلَة' },
  'table-behind': { en: 'behind the table', fr: 'derrière la table', ar: 'خَلْفَ الطَّاوِلَة' },
  'table-front': { en: 'in front of the table', fr: 'devant la table', ar: 'أَمَامَ الطَّاوِلَة' },
  'table-beside': { en: 'beside the table', fr: 'à côté de la table', ar: 'بِجَانِبِ الطَّاوِلَة' },

  'chair-on': { en: 'on the chair', fr: 'sur la chaise', ar: 'عَلَى الْكُرْسِيّ' },
  'chair-under': { en: 'under the chair', fr: 'sous la chaise', ar: 'تَحْتَ الْكُرْسِيّ' },
  'chair-behind': { en: 'behind the chair', fr: 'derrière la chaise', ar: 'خَلْفَ الْكُرْسِيّ' },
  'chair-front': { en: 'in front of the chair', fr: 'devant la chaise', ar: 'أَمَامَ الْكُرْسِيّ' },
  'chair-beside': { en: 'beside the chair', fr: 'à côté de la chaise', ar: 'بِجَانِبِ الْكُرْسِيّ' },

  'bed-on': { en: 'on the bed', fr: 'sur le lit', ar: 'عَلَى السَّرِير' },
  'bed-under': { en: 'under the bed', fr: 'sous le lit', ar: 'تَحْتَ السَّرِير' },
  'bed-behind': { en: 'behind the bed', fr: 'derrière le lit', ar: 'خَلْفَ السَّرِير' },
  'bed-front': { en: 'in front of the bed', fr: 'devant le lit', ar: 'أَمَامَ السَّرِير' },
  'bed-beside': { en: 'beside the bed', fr: 'à côté du lit', ar: 'بِجَانِبِ السَّرِير' },

  'cupboard-in': { en: 'in the cupboard', fr: 'dans l’armoire', ar: 'فِي الْخِزَانَة' },
  'cupboard-on': { en: 'on the cupboard', fr: 'sur l’armoire', ar: 'عَلَى الْخِزَانَة' },
  'cupboard-under': { en: 'under the cupboard', fr: 'sous l’armoire', ar: 'تَحْتَ الْخِزَانَة' },
  'cupboard-behind': { en: 'behind the cupboard', fr: 'derrière l’armoire', ar: 'خَلْفَ الْخِزَانَة' },
  'cupboard-front': { en: 'in front of the cupboard', fr: 'devant l’armoire', ar: 'أَمَامَ الْخِزَانَة' },
  'cupboard-beside': { en: 'beside the cupboard', fr: 'à côté de l’armoire', ar: 'بِجَانِبِ الْخِزَانَة' },

  'box-in': { en: 'in the box', fr: 'dans la boîte', ar: 'فِي الصُّنْدُوق' },
  'box-behind': { en: 'behind the box', fr: 'derrière la boîte', ar: 'خَلْفَ الصُّنْدُوق' },
  'box-front': { en: 'in front of the box', fr: 'devant la boîte', ar: 'أَمَامَ الصُّنْدُوق' },
  'box-beside': { en: 'beside the box', fr: 'à côté de la boîte', ar: 'بِجَانِبِ الصُّنْدُوق' },

  'basket-in': { en: 'in the basket', fr: 'dans le panier', ar: 'فِي السَّلَّة' },
  'basket-behind': { en: 'behind the basket', fr: 'derrière le panier', ar: 'خَلْفَ السَّلَّة' },
  'basket-front': { en: 'in front of the basket', fr: 'devant le panier', ar: 'أَمَامَ السَّلَّة' },
  'basket-beside': { en: 'beside the basket', fr: 'à côté du panier', ar: 'بِجَانِبِ السَّلَّة' },

  'house-in': { en: 'in the house', fr: 'dans la maison', ar: 'فِي الْبَيْت' },
  'house-on': { en: 'on the house', fr: 'sur la maison', ar: 'عَلَى الْبَيْت' },
  'house-behind': { en: 'behind the house', fr: 'derrière la maison', ar: 'خَلْفَ الْبَيْت' },
  'house-front': { en: 'in front of the house', fr: 'devant la maison', ar: 'أَمَامَ الْبَيْت' },
  'house-beside': { en: 'beside the house', fr: 'à côté de la maison', ar: 'بِجَانِبِ الْبَيْت' },

  'tree-under': { en: 'under the tree', fr: 'sous l’arbre', ar: 'تَحْتَ الشَّجَرَة' },
  'tree-behind': { en: 'behind the tree', fr: 'derrière l’arbre', ar: 'خَلْفَ الشَّجَرَة' },
  'tree-front': { en: 'in front of the tree', fr: 'devant l’arbre', ar: 'أَمَامَ الشَّجَرَة' },
  'tree-beside': { en: 'beside the tree', fr: 'à côté de l’arbre', ar: 'بِجَانِبِ الشَّجَرَة' },

  // "À la gauche du robot" is the robot's own left. "À gauche du robot" could also be ours.
  'robot-left': { en: 'on the robot’s left', fr: 'à\u00A0la\u00A0gauche du robot', ar: 'عَنْ يَسَارِ الرُّوبُوت' },
  'robot-right': { en: 'on the robot’s right', fr: 'à\u00A0la\u00A0droite du robot', ar: 'عَنْ يَمِينِ الرُّوبُوت' },
  'robot-behind': { en: 'behind the robot', fr: 'derrière le robot', ar: 'خَلْفَ الرُّوبُوت' },
  'robot-front': { en: 'in front of the robot', fr: 'devant le robot', ar: 'أَمَامَ الرُّوبُوت' },

  'child-left': { en: 'on the child’s left', fr: 'à\u00A0la\u00A0gauche de l’enfant', ar: 'عَنْ يَسَارِ الطِّفْل' },
  'child-right': { en: 'on the child’s right', fr: 'à\u00A0la\u00A0droite de l’enfant', ar: 'عَنْ يَمِينِ الطِّفْل' },
  'child-behind': { en: 'behind the child', fr: 'derrière l’enfant', ar: 'خَلْفَ الطِّفْل' },
  'child-front': { en: 'in front of the child', fr: 'devant l’enfant', ar: 'أَمَامَ الطِّفْل' },

  'bear-left': { en: 'on the bear’s left', fr: 'à\u00A0la\u00A0gauche de l’ours', ar: 'عَنْ يَسَارِ الدُّبّ' },
  'bear-right': { en: 'on the bear’s right', fr: 'à\u00A0la\u00A0droite de l’ours', ar: 'عَنْ يَمِينِ الدُّبّ' },
  'bear-behind': { en: 'behind the bear', fr: 'derrière l’ours', ar: 'خَلْفَ الدُّبّ' },
  'bear-front': { en: 'in front of the bear', fr: 'devant l’ours', ar: 'أَمَامَ الدُّبّ' },
});

/** What stands there, alone, and for "between … and …": the first of two keeps its last vowel. */
export const MARK_NAMES = defineStrings('where.marks', {
  table: { en: 'the table', fr: 'la table', ar: 'الطَّاوِلَة' },
  chair: { en: 'the chair', fr: 'la chaise', ar: 'الْكُرْسِيّ' },
  bed: { en: 'the bed', fr: 'le lit', ar: 'السَّرِير' },
  cupboard: { en: 'the cupboard', fr: 'l’armoire', ar: 'الْخِزَانَة' },
  box: { en: 'the box', fr: 'la boîte', ar: 'الصُّنْدُوق' },
  basket: { en: 'the basket', fr: 'le panier', ar: 'السَّلَّة' },
  house: { en: 'the house', fr: 'la maison', ar: 'الْبَيْت' },
  tree: { en: 'the tree', fr: 'l’arbre', ar: 'الشَّجَرَة' },
  robot: { en: 'the robot', fr: 'le robot', ar: 'الرُّوبُوت' },
  child: { en: 'the child', fr: 'l’enfant', ar: 'الطِّفْل' },
  bear: { en: 'the bear', fr: 'l’ours', ar: 'الدُّبّ' },
});
export const FIRST_OF_TWO = defineStrings('where.first', {
  table: { en: 'the table', fr: 'la table', ar: 'الطَّاوِلَةِ' },
  chair: { en: 'the chair', fr: 'la chaise', ar: 'الْكُرْسِيِّ' },
  bed: { en: 'the bed', fr: 'le lit', ar: 'السَّرِيرِ' },
  cupboard: { en: 'the cupboard', fr: 'l’armoire', ar: 'الْخِزَانَةِ' },
  box: { en: 'the box', fr: 'la boîte', ar: 'الصُّنْدُوقِ' },
  basket: { en: 'the basket', fr: 'le panier', ar: 'السَّلَّةِ' },
  house: { en: 'the house', fr: 'la maison', ar: 'الْبَيْتِ' },
  tree: { en: 'the tree', fr: 'l’arbre', ar: 'الشَّجَرَةِ' },
});

/**
 * Questions and wishes. Names in the library have no articles, and nobody knows their gender. French
 * says "notre", which fits all of them. When a name is not a simple word, it stands before a colon.
 */
export const S = defineStrings('where', {
  between: { en: 'between {a} and {b}', fr: 'entre {a} et {b}', ar: 'بَيْنَ {a} وَ{b}' },
  /** Two conditions at once. */
  both: { en: '{a}, {b}', fr: '{a}, {b}', ar: '{a}، {b}' },

  askThe: { en: 'Where is the {name}?', fr: 'Où est notre {name} ?', ar: 'أَيْنَ {name}؟' },
  askMany: { en: 'Where are the {name}?', fr: 'Où sont nos {name} ?', ar: 'أَيْنَ {name}؟' },
  askCalled: { en: 'Where is {name}?', fr: 'Où est {name} ?', ar: 'أَيْنَ {name}؟' },
  askPlain: { en: '{name}: where is it?', fr: '{name} : c’est où ?', ar: '{name}: أَيْنَ الْمَكَان؟' },

  putThe: { en: 'Put the {name} {place}.', fr: 'Mets notre {name} {place}.', ar: 'نَضَعُ {name} {place}.' },
  putMany: { en: 'Put the {name} {place}.', fr: 'Mets nos {name} {place}.', ar: 'نَضَعُ {name} {place}.' },
  putCalled: { en: 'Put {name} {place}.', fr: 'Mets {name} {place}.', ar: 'نَضَعُ {name} {place}.' },
  putPlain: { en: '{name}: {place}.', fr: '{name} : {place}.', ar: '{name}: {place}.' },

  thatIs: { en: 'That is {place}.', fr: 'Ça, c’est {place}.', ar: 'هٰذَا {place}.' },
  itIs: { en: 'Yes, {place}!', fr: 'Oui, {place} !', ar: 'نَعَمْ، {place}!' },
  done: { en: 'Everything is in its place!', fr: 'Tout est à sa place !', ar: 'كُلُّ شَيْءٍ فِي مَكَانِه!' },
  listen: { en: 'Listen again: {text}', fr: 'Écouter encore : {text}', ar: 'اِسْتِمَاعٌ مِنْ جَدِيد: {text}' },
  answers: { en: 'Where it could be', fr: 'Les places possibles', ar: 'اَلْأَمَاكِنُ الْمُمْكِنَة' },
  shown: { en: 'The answer: {text}', fr: 'La réponse : {text}', ar: 'اَلْجَوَاب: {text}' },

  left: { en: 'left', fr: 'gauche', ar: 'يَسَار' },
  right: { en: 'right', fr: 'droite', ar: 'يَمِين' },
  leftHand: { en: 'the left hand', fr: 'la main gauche', ar: 'الْيَدُ الْيُسْرَى' },
  rightHand: { en: 'the right hand', fr: 'la main droite', ar: 'الْيَدُ الْيُمْنَى' },
  /** The first hint: the hand has turned upright, or we look at somebody from behind. */
  tipHand: { en: 'Hold up your own hand like this one. Where is your thumb?', fr: 'Mets ta main comme celle-ci. Où est ton pouce ?', ar: 'لِنَرْفَعْ يَدَنَا مِثْلَ هٰذِهِ الْيَد. أَيْنَ الْإِبْهَام؟' },
  tipPerson: { en: 'We are standing behind. Let’s hold up the same hand!', fr: 'On est juste derrière. Lève la même main !', ar: 'نَحْنُ نَقِفُ فِي الْخَلْف. لِنَرْفَعِ الْيَدَ نَفْسَهَا!' },
  /** For screen readers, who cannot see the picture. */
  handBack: { en: 'The back of a hand', fr: 'Le dos d’une main', ar: 'ظَهْرُ يَد' },
  handPalm: { en: 'The palm of a hand', fr: 'La paume d’une main', ar: 'بَاطِنُ يَد' },
  facing: { en: 'Seen from the front, one hand up: {name}', fr: 'De face, une main levée : {name}', ar: 'مِنَ الْأَمَامِ، وَالْيَدُ مَرْفُوعَة: {name}' },
  turnedAway: { en: 'Seen from behind, one hand up: {name}', fr: 'De dos, une main levée : {name}', ar: 'مِنَ الْخَلْفِ، وَالْيَدُ مَرْفُوعَة: {name}' },
});

export const PAPER = defineStrings('where.paper', {
  tick: { en: 'Look at each picture. Tick the right words.', fr: 'Regarde chaque image. Coche les bons mots.', ar: 'نَنْظُرُ إِلَى كُلِّ صُورَة، ثُمَّ نَضَعُ عَلَامَةً عِنْدَ الْكَلِمَاتِ الصَّحِيحَة.' },
  hands: { en: 'Colour the left hands red and the right hands blue.', fr: 'Colorie les mains gauches en rouge et les mains droites en bleu.', ar: 'نُلَوِّنُ الْأَيْدِيَ الْيُسْرَى بِالْأَحْمَرِ وَالْأَيْدِيَ الْيُمْنَى بِالْأَزْرَق.' },
  raised: { en: 'Whoever holds up a hand: colour only that one.', fr: 'Quand quelqu’un lève une main, colorie seulement celle-là.', ar: 'إِذَا رَفَعَ أَحَدٌ يَدًا، نُلَوِّنُ تِلْكَ الْيَدَ فَقَطْ.' },
});
