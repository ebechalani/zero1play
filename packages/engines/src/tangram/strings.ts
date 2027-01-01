import { defineStrings, type Phrase } from '@zero1/i18n';
import type { Shape } from './forms.ts';
import type { FigureId, PictureId } from './gallery.ts';
import type { Kind } from './geometry.ts';

/** What children hear, and read when they use keys or a screen reader. */
export const S = defineStrings('tangram', {
  turn: { en: 'Turn', fr: 'Tourne', ar: 'نُدِيرُ الْقِطْعَة' },
  flip: { en: 'Flip', fr: 'Retourne', ar: 'نَقْلِبُ الْقِطْعَة' },
  board: { en: 'The board. To lay: {name}', fr: 'Le plateau. À composer : {name}', ar: 'اَللَّوْحَة. لِنُرَكِّبْ: {name}' },
  howToLay: {
    en: 'Press Enter to pick up a piece, choose a place with the arrow keys and press Enter again. Escape puts it back.',
    fr: 'Appuie sur Entrée pour prendre une pièce, choisis une place avec les flèches, puis appuie encore sur Entrée. Échap la remet à sa place.',
    ar: 'نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ لِنَأْخُذَ قِطْعَةً، ثُمَّ نَخْتَارُ مَكَانًا بِالْأَسْهُمِ وَنَضْغَطُ مِفْتَاحَ الْإِدْخَالِ مَرَّةً أُخْرَى. مِفْتَاحُ Escape يُعِيدُهَا إِلَى مَكَانِهَا.',
  },
  howToMove: {
    en: 'Arrow keys move the piece, R turns it, F flips it and Enter puts it down. Escape puts it back.',
    fr: 'Les flèches déplacent la pièce, R la tourne, F la retourne et Entrée la pose. Échap la remet à sa place.',
    ar: 'اَلْأَسْهُمُ تُحَرِّكُ الْقِطْعَةَ، وَمِفْتَاحُ R يُدِيرُهَا، وَمِفْتَاحُ F يَقْلِبُهَا، وَمِفْتَاحُ الْإِدْخَالِ يَضَعُهَا. مِفْتَاحُ Escape يُعِيدُهَا إِلَى مَكَانِهَا.',
  },
  inHand: { en: '{piece} in hand', fr: 'Pièce en main : {piece}', ar: 'فِي الْيَدِ: {piece}' },
  fits: { en: '{piece}: it fits!', fr: '{piece} : ça va là !', ar: '{piece}: فِي مَكَانِهَا!' },
  notHere: { en: 'Not here', fr: 'Pas ici', ar: 'لَيْسَ هُنَا' },
  isLying: { en: '{piece} lies on the board', fr: 'Pièce posée sur le plateau : {piece}', ar: 'عَلَى اللَّوْحَة: {piece}' },
  isBack: { en: '{piece} is back', fr: 'Pièce rangée : {piece}', ar: 'عَادَتْ إِلَى مَكَانِهَا: {piece}' },
  turned: { en: '{piece}, turned by {degrees} degrees', fr: '{piece}, tournée de {degrees} degrés', ar: '{piece}، دَرَجَةُ الدَّوَرَان: {degrees}' },
  hintPiece: { en: 'This piece goes here: {piece}', fr: 'Cette pièce va là : {piece}', ar: 'هُنَا مَكَانُ هٰذِهِ الْقِطْعَة: {piece}' },
  hintTurn: {
    en: 'Turn this piece until it looks like the glowing shape: {piece}',
    fr: 'Tourne cette pièce pour qu’elle ressemble à la forme qui brille : {piece}',
    ar: 'نُدِيرُ هٰذِهِ الْقِطْعَةَ حَتَّى تُشْبِهَ الشَّكْلَ الْمُضِيء: {piece}',
  },
  hintFlip: { en: 'Flip this piece with the round button: {piece}', fr: 'Retourne cette pièce avec le bouton rond : {piece}', ar: 'نَقْلِبُ هٰذِهِ الْقِطْعَةَ بِالزِّرِّ الْمُسْتَدِير: {piece}' },
  hintAway: { en: 'This piece is in the way: {piece}', fr: 'Cette pièce gêne : {piece}', ar: 'هٰذِهِ الْقِطْعَةُ تَسُدُّ الطَّرِيق: {piece}' },
});

export const KIND_NAMES: Record<Kind, Phrase> = defineStrings('tangram.kinds', {
  big: { en: 'Big triangle', fr: 'Grand triangle', ar: 'مُثَلَّثٌ كَبِير' },
  medium: { en: 'Medium triangle', fr: 'Triangle moyen', ar: 'مُثَلَّثٌ مُتَوَسِّط' },
  small: { en: 'Small triangle', fr: 'Petit triangle', ar: 'مُثَلَّثٌ صَغِير' },
  square: { en: 'Square', fr: 'Carré', ar: 'مُرَبَّع' },
  slant: { en: 'Slanted piece', fr: 'Pièce penchée', ar: 'قِطْعَةٌ مَائِلَة' },
});

export const SHAPE_NAMES: Record<Shape, Phrase> = defineStrings('tangram.shapes', {
  circle: { en: 'Circle', fr: 'Rond', ar: 'دَائِرَة' },
  half: { en: 'Half circle', fr: 'Demi-rond', ar: 'نِصْفُ دَائِرَة' },
  square: { en: 'Square', fr: 'Carré', ar: 'مُرَبَّع' },
  triangle: { en: 'Triangle', fr: 'Triangle', ar: 'مُثَلَّث' },
  bar: { en: 'Bar', fr: 'Barre', ar: 'عَصًا' },
});

/** Said when a picture is finished. */
export const NAMES: Record<FigureId | PictureId, Phrase> = defineStrings('tangram.names', {
  cat: { en: 'A cat!', fr: 'Un chat !', ar: 'قِطَّة!' },
  dog: { en: 'A dog!', fr: 'Un chien !', ar: 'كَلْب!' },
  rabbit: { en: 'A rabbit!', fr: 'Un lapin !', ar: 'أَرْنَب!' },
  duck: { en: 'A duck!', fr: 'Un canard !', ar: 'بَطَّة!' },
  swan: { en: 'A swan!', fr: 'Un cygne !', ar: 'بَجَعَة!' },
  horse: { en: 'A horse!', fr: 'Un cheval !', ar: 'حِصَان!' },
  giraffe: { en: 'A giraffe!', fr: 'Une girafe !', ar: 'زَرَافَة!' },
  camel: { en: 'A camel!', fr: 'Un chameau !', ar: 'جَمَل!' },
  goat: { en: 'A goat!', fr: 'Une chèvre !', ar: 'مَاعِز!' },
  elephant: { en: 'An elephant!', fr: 'Un éléphant !', ar: 'فِيل!' },
  turtle: { en: 'A turtle!', fr: 'Une tortue !', ar: 'سُلَحْفَاة!' },
  cow: { en: 'A cow!', fr: 'Une vache !', ar: 'بَقَرَة!' },
  butterfly: { en: 'A butterfly!', fr: 'Un papillon !', ar: 'فَرَاشَة!' },
  whale: { en: 'A whale!', fr: 'Une baleine !', ar: 'حُوت!' },
  fish: { en: 'A fish!', fr: 'Un poisson !', ar: 'سَمَكَة!' },
  fox: { en: 'A fox!', fr: 'Un renard !', ar: 'ثَعْلَب!' },
  rocket: { en: 'A rocket!', fr: 'Une fusée !', ar: 'صَارُوخ!' },
  runner: { en: 'A runner!', fr: 'Un coureur !', ar: 'عَدَّاء!' },
  tulip: { en: 'A tulip!', fr: 'Une tulipe !', ar: 'زَهْرَةُ تُولِيب!' },
  candle: { en: 'A candle!', fr: 'Une bougie !', ar: 'شَمْعَة!' },
  teapot: { en: 'A teapot!', fr: 'Une théière !', ar: 'إِبْرِيقُ شَاي!' },
  boat: { en: 'A sailing boat!', fr: 'Un voilier !', ar: 'مَرْكَبٌ شِرَاعِيّ!' },
  plane: { en: 'An airplane!', fr: 'Un avion !', ar: 'طَائِرَة!' },
  house: { en: 'A house!', fr: 'Une maison !', ar: 'بَيْت!' },
  acrobat: { en: 'An acrobat!', fr: 'Un acrobate !', ar: 'بَهْلَوَان!' },
  crown: { en: 'A crown!', fr: 'Une couronne !', ar: 'تَاج!' },
  tree: { en: 'A fir tree!', fr: 'Un sapin !', ar: 'شَجَرَةُ تَنُّوب!' },
  shirt: { en: 'A T-shirt!', fr: 'Un tee-shirt !', ar: 'قَمِيص!' },
  arrow: { en: 'An arrow!', fr: 'Une flèche !', ar: 'سَهْم!' },
  heart: { en: 'A heart!', fr: 'Un cœur !', ar: 'قَلْب!' },
  lollipop: { en: 'A lollipop!', fr: 'Une sucette !', ar: 'مَصَّاصَة!' },
  mushroom: { en: 'A mushroom!', fr: 'Un champignon !', ar: 'فُطْر!' },
  'apple-tree': { en: 'A tree!', fr: 'Un arbre !', ar: 'شَجَرَة!' },
  kitten: { en: 'A cat!', fr: 'Un chat !', ar: 'قِطَّة!' },
  goldfish: { en: 'A fish!', fr: 'Un poisson !', ar: 'سَمَكَة!' },
  snail: { en: 'A snail!', fr: 'Un escargot !', ar: 'حَلَزُون!' },
  'ice-cream': { en: 'An ice cream!', fr: 'Une glace !', ar: 'مُثَلَّجَات!' },
  'sailing-boat': { en: 'A boat!', fr: 'Un bateau !', ar: 'مَرْكَب!' },
  balloon: { en: 'A balloon!', fr: 'Un ballon !', ar: 'بَالُون!' },
  duckling: { en: 'A duck!', fr: 'Un canard !', ar: 'بَطَّة!' },
  bear: { en: 'A bear!', fr: 'Un ours !', ar: 'دُبّ!' },
  snowman: { en: 'A snowman!', fr: 'Un bonhomme de neige !', ar: 'رَجُلُ ثَلْج!' },
  'little-house': { en: 'A house!', fr: 'Une maison !', ar: 'بَيْت!' },
  car: { en: 'A car!', fr: 'Une voiture !', ar: 'سَيَّارَة!' },
  tortoise: { en: 'A turtle!', fr: 'Une tortue !', ar: 'سُلَحْفَاة!' },
  moth: { en: 'A butterfly!', fr: 'Un papillon !', ar: 'فَرَاشَة!' },
  'space-rocket': { en: 'A rocket!', fr: 'Une fusée !', ar: 'صَارُوخ!' },
  flower: { en: 'A flower!', fr: 'Une fleur !', ar: 'زَهْرَة!' },
  train: { en: 'A train!', fr: 'Un train !', ar: 'قِطَار!' },
  robot: { en: 'A robot!', fr: 'Un robot !', ar: 'رُوبُوت!' },
});

/** What there is to do on paper. */
export const PAPER = defineStrings('tangram.paper', {
  lay: {
    en: 'Cut out the seven pieces on the last page and fill the big shapes with them.',
    fr: 'Découpe les sept pièces de la dernière page et remplis les grandes formes avec elles.',
    ar: 'نَقُصُّ الْقِطَعَ السَّبْعَ مِنَ الصَّفْحَةِ الْأَخِيرَةِ وَنَمْلَأُ بِهَا الْأَشْكَالَ الْكَبِيرَة.',
  },
  cut: { en: 'Cut out the seven pieces. One set is for a friend.', fr: 'Découpe les sept pièces. Un des deux jeux est pour un ami.', ar: 'نَقُصُّ الْقِطَعَ السَّبْع. إِحْدَى الْمَجْمُوعَتَيْنِ لِصَدِيق.' },
  glue: { en: 'Cut out the pieces and glue them in their places.', fr: 'Découpe les pièces et colle-les à leur place.', ar: 'نَقُصُّ الْقِطَعَ وَنُلْصِقُهَا فِي أَمَاكِنِهَا.' },
  glueSome: {
    en: 'Cut out the pieces and glue them in their places. Some are left over.',
    fr: 'Découpe les pièces et colle-les à leur place. Certaines sont en trop.',
    ar: 'نَقُصُّ الْقِطَعَ وَنُلْصِقُهَا فِي أَمَاكِنِهَا. هُنَاكَ قِطَعٌ زَائِدَة.',
  },
});
