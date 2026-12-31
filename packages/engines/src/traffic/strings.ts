import { defineStrings } from '@zero1/i18n';
import type { Model } from './vehicles.ts';

export const S = defineStrings('traffic', {
  board: { en: 'Car park', fr: 'Parking', ar: 'مَوْقِفُ السَّيَّارَات' },
  undo: { en: 'One move back', fr: 'Un coup en arrière', ar: 'حَرَكَةٌ إِلَى الْوَرَاء' },
  restart: { en: 'From the beginning', fr: 'Depuis le début', ar: 'مِنَ الْبِدَايَة' },
  count: { en: 'Moves: {moves}. {best} are enough.', fr: 'Coups : {moves}. {best} suffisent.', ar: 'الْحَرَكَات: {moves}. تَكْفِي {best}.' },
  place: { en: '{name}, row {row}, column {col}', fr: '{name}, ligne {row}, colonne {col}', ar: '{name}، الصَّفُّ {row}، الْعَمُودُ {col}' },
  free: { en: '{place}. Free: {ways}', fr: '{place}. Libre : {ways}', ar: '{place}. الْمَجَالُ مَفْتُوح: {ways}' },
  stuck: { en: '{place}. Stuck', fr: '{place}. Ne peut pas bouger', ar: '{place}. لَا مَجَالَ لِلْحَرَكَة' },
  left: { en: 'left', fr: 'à gauche', ar: 'إِلَى الْيَسَار' },
  right: { en: 'right', fr: 'à droite', ar: 'إِلَى الْيَمِين' },
  up: { en: 'up', fr: 'en haut', ar: 'إِلَى الْأَعْلَى' },
  down: { en: 'down', fr: 'en bas', ar: 'إِلَى الْأَسْفَل' },
  open: { en: 'The way is free!', fr: 'La voie est libre !', ar: 'الطَّرِيقُ مَفْتُوح!' },
  out: { en: 'The taxi is out!', fr: 'Le taxi est sorti !', ar: 'خَرَجَ التَّاكْسِي!' },
  shortest: { en: 'The shortest way!', fr: 'Le chemin le plus court !', ar: 'هٰذَا أَقْصَرُ طَرِيق!' },
  helpMove: { en: 'This one can move: {name}', fr: 'Ce véhicule peut bouger : {name}', ar: 'هٰذِهِ تَتَحَرَّكُ الْآن: {name}' },
});

export const NAMES = defineStrings('traffic.names', {
  taxi: { en: 'The red taxi', fr: 'Le taxi rouge', ar: 'التَّاكْسِي الْأَحْمَر' },
  smallCar: { en: 'Striped car', fr: 'Voiture à rayures', ar: 'السَّيَّارَةُ الْمُخَطَّطَة' },
  beetle: { en: 'Spotted car', fr: 'Voiture à pois', ar: 'السَّيَّارَةُ الْمُنَقَّطَة' },
  cabrio: { en: 'Open car', fr: 'Cabriolet', ar: 'السَّيَّارَةُ الْمَكْشُوفَة' },
  pickup: { en: 'Pumpkin truck', fr: 'Camionnette aux citrouilles', ar: 'سَيَّارَةُ الْيَقْطِين' },
  van: { en: 'Van with suitcases', fr: 'Fourgon aux valises', ar: 'سَيَّارَةُ الْحَقَائِب' },
  iceCream: { en: 'Ice cream van', fr: 'Camion de glaces', ar: 'سَيَّارَةُ الْمُثَلَّجَات' },
  bus: { en: 'Bus', fr: 'Bus', ar: 'الْحَافِلَة' },
  fireEngine: { en: 'Fire engine', fr: 'Camion de pompiers', ar: 'سَيَّارَةُ الْإِطْفَاء' },
  ballLorry: { en: 'Lorry full of balls', fr: 'Camion de ballons', ar: 'شَاحِنَةُ الْكُرَات' },
  timberLorry: { en: 'Timber lorry', fr: 'Camion de bois', ar: 'شَاحِنَةُ الْخَشَب' },
  milkLorry: { en: 'Milk lorry', fr: 'Camion de lait', ar: 'شَاحِنَةُ الْحَلِيب' },
} satisfies Record<Model, unknown>);
