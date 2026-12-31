import { defineStrings } from '@zero1/i18n';
import type { Load } from './loads.ts';

export const S = defineStrings('train', {
  station: { en: 'The train in the station', fr: 'Le train en gare', ar: 'الْقِطَارُ فِي الْمَحَطَّة' },
  yours: { en: 'Our train', fr: 'Notre train', ar: 'قِطَارُنَا' },
  shed: { en: 'Wagons in the shed', fr: 'Les wagons du hangar', ar: 'عَرَبَاتُ الْمُسْتَوْدَع' },
  loco: { en: 'The locomotive', fr: 'La locomotive', ar: 'الْقَاطِرَة' },
  go: { en: 'Green light: the train leaves', fr: 'Feu vert : le train part', ar: 'الضَّوْءُ الْأَخْضَر: يَنْطَلِقُ الْقِطَار' },
  again: { en: 'Look at the train again', fr: 'Revoir le train', ar: 'لِنَرَ الْقِطَارَ مَرَّةً أُخْرَى' },
  wagon: { en: '{n}: {name}', fr: '{n} : {name}', ar: '{n}: {name}' },
  place: { en: 'place {n}', fr: 'place {n}', ar: 'الْمَكَانُ {n}' },
  howTo: {
    en: 'Press Enter to put it into the place that is waiting.',
    fr: 'La touche Entrée met le wagon à la place qui attend.',
    ar: 'مِفْتَاحُ الْإِدْخَالِ يَضَعُ الْعَرَبَةَ فِي الْمَكَانِ الَّذِي يَنْتَظِر.',
  },
  stands: { en: 'The train: {names}.', fr: 'Le train : {names}.', ar: 'الْقِطَار: {names}.' },
  gone: { en: 'The train is gone. The shed is open.', fr: 'Le train est parti. Le hangar est ouvert.', ar: 'غَادَرَ الْقِطَار. الْمُسْتَوْدَعُ مَفْتُوح.' },
  fits: { en: 'Place {n}: {name}. It fits!', fr: 'Place {n} : {name}. C’est ça !', ar: 'الْمَكَانُ {n}: {name}. هٰذَا صَحِيح!' },
  notHere: { en: '{name}. Not in this place.', fr: '{name}. Pas à cette place.', ar: '{name}. لَيْسَ فِي هٰذَا الْمَكَان.' },
  whole: { en: 'The train is ready.', fr: 'Le train est prêt.', ar: 'الْقِطَارُ جَاهِز.' },
  next: { en: 'Place {n} is waiting for: {name}.', fr: 'La place {n} attend : {name}.', ar: 'الْمَكَانُ {n} يَنْتَظِر: {name}.' },
  backwards: { en: 'Now backwards: the last wagon comes first!', fr: 'Maintenant à l’envers : le dernier wagon passe devant !', ar: 'وَالْآنَ بِالْعَكْس: الْعَرَبَةُ الْأَخِيرَةُ تَأْتِي أَوَّلًا!' },
  thenSame: { en: 'Then we build it again!', fr: 'Ensuite, on le reconstruit !', ar: 'ثُمَّ نَبْنِيهِ مِنْ جَدِيد!' },
  thenBackwards: { en: 'Then we build it backwards!', fr: 'Ensuite, on le reconstruit à l’envers !', ar: 'ثُمَّ نَبْنِيهِ بِالْعَكْس!' },
  thenNeighbours: { en: 'Who is behind whom?', fr: 'Qui est derrière qui ?', ar: 'مَنْ يَقِفُ خَلْفَ مَنْ؟' },
  behind: { en: 'What was behind this wagon?', fr: 'Qu’est-ce qu’il y avait derrière ce wagon ?', ar: 'مَاذَا كَانَ خَلْفَ هٰذِهِ الْعَرَبَة؟' },
  before: { en: 'What was in front of this wagon?', fr: 'Qu’est-ce qu’il y avait devant ce wagon ?', ar: 'مَاذَا كَانَ أَمَامَ هٰذِهِ الْعَرَبَة؟' },
});

/** Said when a wagon is touched. */
export const NAMES = defineStrings('train.loads', {
  water: { en: 'Water', fr: 'De l’eau', ar: 'مَاء' },
  juice: { en: 'Orange juice', fr: 'Du jus d’orange', ar: 'عَصِيرُ بُرْتُقَال' },
  'yellow-crane': { en: 'The yellow crane', fr: 'La grue jaune', ar: 'الرَّافِعَةُ الصَّفْرَاء' },
  'red-crane': { en: 'The red crane', fr: 'La grue rouge', ar: 'الرَّافِعَةُ الْحَمْرَاء' },
  'brown-logs': { en: 'Brown logs', fr: 'Des troncs bruns', ar: 'جُذُوعٌ بُنِّيَّة' },
  'white-logs': { en: 'White logs', fr: 'Des troncs blancs', ar: 'جُذُوعٌ بَيْضَاء' },
  'blue-coach': { en: 'The blue coach', fr: 'La voiture bleue', ar: 'الْعَرَبَةُ الزَّرْقَاء' },
  'pink-coach': { en: 'The pink coach', fr: 'La voiture rose', ar: 'الْعَرَبَةُ الْوَرْدِيَّة' },
  coal: { en: 'Coal', fr: 'Du charbon', ar: 'فَحْم' },
  sand: { en: 'Sand', fr: 'Du sable', ar: 'رَمْل' },
  'giraffe-wagon': { en: 'The giraffe', fr: 'La girafe', ar: 'الزَّرَافَة' },
  'elephant-wagon': { en: 'The elephant', fr: 'L’éléphant', ar: 'الْفِيل' },
  tulips: { en: 'Tulips', fr: 'Des tulipes', ar: 'أَزْهَارُ التُّولِيب' },
  sunflowers: { en: 'Sunflowers', fr: 'Des tournesols', ar: 'أَزْهَارُ دَوَّارِ الشَّمْس' },
  'red-tent': { en: 'The red circus tent', fr: 'Le chapiteau rouge', ar: 'خَيْمَةُ السِّيرْكِ الْحَمْرَاء' },
  'blue-tent': { en: 'The blue circus tent', fr: 'Le chapiteau bleu', ar: 'خَيْمَةُ السِّيرْكِ الزَّرْقَاء' },
  balloons: { en: 'Round balloons', fr: 'Des ballons ronds', ar: 'بَالُونَاتٌ مُسْتَدِيرَة' },
  hearts: { en: 'Heart balloons', fr: 'Des ballons en cœur', ar: 'بَالُونَاتٌ كَالْقُلُوب' },
  'fish-tank': { en: 'The fish', fr: 'Le poisson', ar: 'السَّمَكَة' },
  'octopus-tank': { en: 'The octopus', fr: 'La pieuvre', ar: 'الْأُخْطُبُوط' },
} satisfies Record<Load, { en: string; fr: string; ar: string }>);

export const PAPER = defineStrings('train.paper', {
  todo: {
    en: 'Look at the train and cover it with your hand or a sheet. Then write the place of each wagon: {a}, {b}, {c} … Those that were not there stay empty.',
    fr: 'Regarde le train, puis cache-le avec une feuille. Écris ensuite la place de chaque wagon : {a}, {b}, {c}… Ceux qui n’y étaient pas restent vides.',
    ar: 'نَنْظُرُ إِلَى الْقِطَارِ ثُمَّ نُغَطِّيهِ بِوَرَقَة. بَعْدَ ذٰلِكَ نَكْتُبُ مَكَانَ كُلِّ عَرَبَة: {a}، {b}، {c}… وَنَتْرُكُ مَا لَمْ يَكُنْ فِي الْقِطَارِ فَارِغًا.',
  },
  cover: { en: 'Cover the train up to this line.', fr: 'Cache le train jusqu’à cette ligne.', ar: 'نُغَطِّي الْقِطَارَ حَتَّى هٰذَا الْخَطّ.' },
});
