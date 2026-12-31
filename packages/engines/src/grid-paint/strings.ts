import { definePlural, defineStrings, type Phrase } from '@zero1/i18n';
import type { Kind, PaintName, Shape } from './paints.ts';

export const S = defineStrings('grid-paint', {
  model: { en: 'The pattern', fr: 'Le modèle', ar: 'اَلنَّمُوذَج' },
  canvas: { en: 'Our squares, {cols} across and {rows} down', fr: 'Nos cases : {cols} en largeur, {rows} en hauteur', ar: 'مُرَبَّعَاتُنَا: {cols} عَرْضًا، {rows} طُولًا' },
  row: { en: 'Row {n}: {things}', fr: 'Ligne {n} : {things}', ar: 'اَلصَّفُّ {n}: {things}' },
  place: { en: 'Row {row}, square {col}: {thing}', fr: 'Ligne {row}, case {col} : {thing}', ar: 'اَلصَّفُّ {row}، الْمُرَبَّعُ {col}: {thing}' },
  empty: { en: 'empty', fr: 'vide', ar: 'فَارِغ' },
  colours: { en: 'The colours', fr: 'Les couleurs', ar: 'اَلْأَلْوَان' },
  tiles: { en: 'The tiles', fr: 'Les pièces', ar: 'اَلْقِطَع' },
  sponge: { en: 'Sponge', fr: 'Éponge', ar: 'إِسْفَنْجَة' },
  compare: { en: 'Compare', fr: 'Comparer', ar: 'لِنُقَارِنْ' },
  finish: { en: 'Finished', fr: 'J’ai fini', ar: 'اِنْتَهَيْنَا' },
  /** On paper. */
  copyOnPaper: { en: 'Colour the empty squares in the same way.', fr: 'Colorie les cases vides de la même façon.', ar: 'نُلَوِّنُ الْمُرَبَّعَاتِ الْفَارِغَةَ بِالطَّرِيقَةِ نَفْسِهَا.' },
  mirrorOnPaper: { en: 'Colour the mirror image on the other side of the thick line.', fr: 'Colorie l’image en miroir de l’autre côté du trait épais.', ar: 'نُلَوِّنُ الصُّورَةَ الْمُنْعَكِسَةَ فِي الْجِهَةِ الْأُخْرَى مِنَ الْخَطِّ السَّمِيك.' },
  mosaicOnPaper: { en: 'Draw the same mosaic into the empty squares and colour it.', fr: 'Dessine la même mosaïque dans les cases vides, puis colorie-la.', ar: 'نَرْسُمُ الْفُسَيْفِسَاءَ نَفْسَهَا فِي الْمُرَبَّعَاتِ الْفَارِغَة، ثُمَّ نُلَوِّنُهَا.' },
});

/** Told to those who listen to the screen. */
export const DIFFERENT = definePlural('grid-paint.different', {
  en: { one: '{count} square is still different', other: '{count} squares are still different' },
  fr: { one: '{count} case est encore différente', other: '{count} cases sont encore différentes' },
  ar: {
    zero: 'كُلُّ الْمُرَبَّعَاتِ مُتَشَابِهَة',
    one: 'بَقِيَ مُرَبَّعٌ وَاحِدٌ مُخْتَلِف',
    two: 'بَقِيَ مُرَبَّعَانِ مُخْتَلِفَان',
    few: 'بَقِيَتْ {count} مُرَبَّعَاتٍ مُخْتَلِفَة',
    many: 'بَقِيَ {count} مُرَبَّعًا مُخْتَلِفًا',
    other: 'بَقِيَ {count} مُرَبَّعٍ مُخْتَلِف',
  },
});

export const COLOUR_NAMES: Record<PaintName, Phrase> = defineStrings('grid-paint-colours', {
  coral: { en: 'red', fr: 'rouge', ar: 'أَحْمَر' },
  orange: { en: 'orange', fr: 'orange', ar: 'بُرْتُقَالِيّ' },
  yellow: { en: 'yellow', fr: 'jaune', ar: 'أَصْفَر' },
  leaf: { en: 'green', fr: 'vert', ar: 'أَخْضَر' },
  turquoise: { en: 'turquoise', fr: 'turquoise', ar: 'فَيْرُوزِيّ' },
  blue: { en: 'blue', fr: 'bleu', ar: 'أَزْرَق' },
  purple: { en: 'purple', fr: 'violet', ar: 'بَنَفْسَجِيّ' },
  pink: { en: 'pink', fr: 'rose', ar: 'زَهْرِيّ' },
  wood: { en: 'brown', fr: 'marron', ar: 'بُنِّيّ' },
  ink: { en: 'dark blue', fr: 'bleu foncé', ar: 'أَزْرَقُ دَاكِن' },
});

const SHAPES: Record<Shape, Phrase[]> = (() => {
  const T = defineStrings('grid-paint-tiles', {
    square: { en: 'square, {colour}', fr: 'carré, {colour}', ar: 'مُرَبَّع، {colour}' },
    circle: { en: 'circle, {colour}', fr: 'rond, {colour}', ar: 'دَائِرَة، {colour}' },
    triangleUp: { en: 'triangle pointing up, {colour}', fr: 'triangle vers le haut, {colour}', ar: 'مُثَلَّثٌ إِلَى الْأَعْلَى، {colour}' },
    triangleRight: { en: 'triangle pointing right, {colour}', fr: 'triangle vers la droite, {colour}', ar: 'مُثَلَّثٌ إِلَى الْيَمِين، {colour}' },
    triangleDown: { en: 'triangle pointing down, {colour}', fr: 'triangle vers le bas, {colour}', ar: 'مُثَلَّثٌ إِلَى الْأَسْفَل، {colour}' },
    triangleLeft: { en: 'triangle pointing left, {colour}', fr: 'triangle vers la gauche, {colour}', ar: 'مُثَلَّثٌ إِلَى الْيَسَار، {colour}' },
    cornerLowerLeft: { en: 'corner, lower left, {colour}', fr: 'coin en bas à gauche, {colour}', ar: 'زَاوِيَةٌ أَسْفَلَ الْيَسَار، {colour}' },
    cornerUpperLeft: { en: 'corner, upper left, {colour}', fr: 'coin en haut à gauche, {colour}', ar: 'زَاوِيَةٌ أَعْلَى الْيَسَار، {colour}' },
    cornerUpperRight: { en: 'corner, upper right, {colour}', fr: 'coin en haut à droite, {colour}', ar: 'زَاوِيَةٌ أَعْلَى الْيَمِين، {colour}' },
    cornerLowerRight: { en: 'corner, lower right, {colour}', fr: 'coin en bas à droite, {colour}', ar: 'زَاوِيَةٌ أَسْفَلَ الْيَمِين، {colour}' },
    halfUp: { en: 'half circle, round on top, {colour}', fr: 'demi-rond, arrondi en haut, {colour}', ar: 'نِصْفُ دَائِرَةٍ إِلَى الْأَعْلَى، {colour}' },
    halfRight: { en: 'half circle, round on the right, {colour}', fr: 'demi-rond, arrondi à droite, {colour}', ar: 'نِصْفُ دَائِرَةٍ إِلَى الْيَمِين، {colour}' },
    halfDown: { en: 'half circle, round below, {colour}', fr: 'demi-rond, arrondi en bas, {colour}', ar: 'نِصْفُ دَائِرَةٍ إِلَى الْأَسْفَل، {colour}' },
    halfLeft: { en: 'half circle, round on the left, {colour}', fr: 'demi-rond, arrondi à gauche, {colour}', ar: 'نِصْفُ دَائِرَةٍ إِلَى الْيَسَار، {colour}' },
  });
  return {
    square: [T.square],
    circle: [T.circle],
    triangle: [T.triangleUp, T.triangleRight, T.triangleDown, T.triangleLeft],
    corner: [T.cornerLowerLeft, T.cornerUpperLeft, T.cornerUpperRight, T.cornerLowerRight],
    half: [T.halfUp, T.halfRight, T.halfDown, T.halfLeft],
  };
})();
/** The name of a tile. It has room for its colour. */
export const tileName = ({ shape, turn }: Kind): Phrase => SHAPES[shape][turn] ?? SHAPES[shape][0]!;
