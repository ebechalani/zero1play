import { definePlural, defineStrings, type Phrase, type PluralPhrase } from '@zero1/i18n';
import type { LandmarkId, SymbolId } from './plan.ts';
import type { Direction } from './ways.ts';

export const S = defineStrings('treasure', {
  /* The beach. */
  warmer: { en: 'Warmer!', fr: 'Tu chauffes !', ar: 'اِقْتَرَبْنَا!' },
  colder: { en: 'Colder!', fr: 'Tu refroidis !', ar: 'اِبْتَعَدْنَا!' },
  asWarm: { en: 'Just as warm.', fr: 'Aussi chaud.', ar: 'مِثْلُ الْمَرَّةِ السَّابِقَة.' },
  second: { en: 'Now the stones lead to the other treasure.', fr: 'Maintenant, les pierres mènent à l’autre trésor.', ar: 'الْآنَ تَقُودُنَا الْحِجَارَةُ إِلَى الْكَنْزِ الْآخَر.' },
  stone: { en: 'Stone {n} in row {row}', fr: 'Pierre {n}, rangée {row}', ar: 'الْحَجَرُ {n} فِي الصَّفِّ {row}' },
  thermometer: { en: 'Thermometer', fr: 'Thermomètre', ar: 'مِيزَانُ الْحَرَارَة' },
  /* Every kind of search. */
  coin: { en: 'A golden coin', fr: 'Une pièce d’or', ar: 'قِطْعَةٌ ذَهَبِيَّة' },
  found: { en: 'Found: {name}', fr: 'Trouvé : {name}', ar: 'وَجَدْنَا: {name}' },
  lookHere: { en: 'Look here: {name}', fr: 'Regarde ici : {name}', ar: 'لِنَنْظُرْ هُنَا: {name}' },
  /** Said with the solution. */
  hereIs: { en: 'Here it was: {name}', fr: 'C’était ici : {name}', ar: 'كَانَ هُنَا: {name}' },
  /* The map. */
  meet: { en: 'Where {a} and {b} meet.', fr: 'Là où {a} et {b} se croisent.', ar: 'مَكَانُ لِقَاءِ {a} وَ{b}.' },
  goTo: { en: 'Go to {place}.', fr: 'Va en {place}.', ar: 'نَذْهَبُ إِلَى {place}.' },
  here: { en: 'This is {place}.', fr: 'Ici, c’est {place}.', ar: 'هُنَا {place}.' },
  from: { en: 'From {place}: {way}.', fr: 'Depuis {place} : {way}.', ar: 'مِنَ {place}: {way}.' },
  then: { en: ', then ', fr: ', puis ', ar: '، ثُمَّ ' },
  square: { en: 'Column {x}, row {y}', fr: 'Colonne {x}, ligne {y}', ar: 'الْعَمُودُ {x}، الصَّفُّ {y}' },
  start: { en: 'Start', fr: 'Départ', ar: 'الْبِدَايَة' },
  map: { en: 'Treasure map', fr: 'Carte au trésor', ar: 'خَرِيطَةُ الْكَنْز' },
  again: { en: 'Listen again', fr: 'Écouter encore', ar: 'لِنَسْمَعْ مَرَّةً أُخْرَى' },
});

/** What a stone tells. */
export const STEPS = definePlural('treasure.steps', {
  en: { one: '1 step to the treasure', other: '{count} steps to the treasure' },
  fr: { one: '1 pas jusqu’au trésor', other: '{count} pas jusqu’au trésor' },
  ar: { one: 'خُطْوَةٌ وَاحِدَةٌ إِلَى الْكَنْز', two: 'خُطْوَتَانِ إِلَى الْكَنْز', few: '{count} خُطُوَاتٍ إِلَى الْكَنْز', other: '{count} خُطْوَةً إِلَى الْكَنْز' },
});
/** Said when a treasure was found with few stones. */
export const ONLY = definePlural('treasure.only', {
  en: { one: 'Found with only 1 stone!', other: 'Found with only {count} stones!' },
  fr: { one: 'Trouvé avec 1 seule pierre !', other: 'Trouvé avec seulement {count} pierres !' },
  ar: { one: 'قَلَبْنَا حَجَرًا وَاحِدًا فَقَطْ!', two: 'قَلَبْنَا حَجَرَيْنِ فَقَطْ!', few: 'قَلَبْنَا {count} حِجَارَةٍ فَقَطْ!', other: 'قَلَبْنَا {count} حَجَرًا فَقَطْ!' },
});
export const CLEVER = definePlural('treasure.clever', {
  en: { one: 'Found! A clever explorer needs about 1 stone.', other: 'Found! A clever explorer needs about {count} stones.' },
  fr: { one: 'Trouvé ! Un explorateur malin retourne environ 1 pierre.', other: 'Trouvé ! Un explorateur malin retourne environ {count} pierres.' },
  ar: {
    one: 'وَجَدْنَاهُ! يَكْفِي الْمُسْتَكْشِفَ الذَّكِيَّ حَجَرٌ وَاحِد.', two: 'وَجَدْنَاهُ! يَكْفِي الْمُسْتَكْشِفَ الذَّكِيَّ حَجَرَان.',
    few: 'وَجَدْنَاهُ! تَكْفِي الْمُسْتَكْشِفَ الذَّكِيَّ {count} حِجَارَة.', other: 'وَجَدْنَاهُ! يَكْفِي الْمُسْتَكْشِفَ الذَّكِيَّ {count} حَجَرًا.',
  },
});
/** Turned so far. */
export const TURNED = definePlural('treasure.turned', {
  en: { one: '1 stone turned', other: '{count} stones turned' },
  fr: { one: '1 pierre retournée', other: '{count} pierres retournées' },
  ar: { one: 'حَجَرٌ وَاحِدٌ مَقْلُوب', two: 'حَجَرَانِ مَقْلُوبَان', few: '{count} حِجَارَةٍ مَقْلُوبَة', other: '{count} حَجَرًا مَقْلُوبًا' },
});

/** Written on a card below its number, and said behind it: "3 to the right". */
export const PLAIN: Record<Direction, Phrase> = defineStrings('treasure.plain', {
  north: { en: 'up', fr: 'vers le haut', ar: 'إِلَى الْأَعْلَى' },
  east: { en: 'to the right', fr: 'vers la droite', ar: 'إِلَى الْيَمِين' },
  south: { en: 'down', fr: 'vers le bas', ar: 'إِلَى الْأَسْفَل' },
  west: { en: 'to the left', fr: 'vers la gauche', ar: 'إِلَى الْيَسَار' },
});
export const COMPASS: Record<Direction, Phrase> = defineStrings('treasure.compass', {
  north: { en: 'north', fr: 'nord', ar: 'شَمَالًا' },
  east: { en: 'east', fr: 'est', ar: 'شَرْقًا' },
  south: { en: 'south', fr: 'sud', ar: 'جَنُوبًا' },
  west: { en: 'west', fr: 'ouest', ar: 'غَرْبًا' },
});
/** On the compass itself. North and east begin with the same letter in Arabic, so east is written with its last one, as on real compasses. */
export const ROSE: Record<Direction, Phrase> = defineStrings('treasure.rose', {
  north: { en: 'N', fr: 'N', ar: 'ش' },
  east: { en: 'E', fr: 'E', ar: 'ق' },
  south: { en: 'S', fr: 'S', ar: 'ج' },
  west: { en: 'W', fr: 'O', ar: 'غ' },
});
export const SQUARES: Record<Direction, PluralPhrase> = {
  north: definePlural('treasure.north', {
    en: { one: '1 square north', other: '{count} squares north' },
    fr: { one: '1 case vers le nord', other: '{count} cases vers le nord' },
    ar: { one: 'مُرَبَّعًا وَاحِدًا شَمَالًا', two: 'مُرَبَّعَيْنِ شَمَالًا', few: '{count} مُرَبَّعَاتٍ شَمَالًا', other: '{count} مُرَبَّعًا شَمَالًا' },
  }),
  east: definePlural('treasure.east', {
    en: { one: '1 square east', other: '{count} squares east' },
    fr: { one: '1 case vers l’est', other: '{count} cases vers l’est' },
    ar: { one: 'مُرَبَّعًا وَاحِدًا شَرْقًا', two: 'مُرَبَّعَيْنِ شَرْقًا', few: '{count} مُرَبَّعَاتٍ شَرْقًا', other: '{count} مُرَبَّعًا شَرْقًا' },
  }),
  south: definePlural('treasure.south', {
    en: { one: '1 square south', other: '{count} squares south' },
    fr: { one: '1 case vers le sud', other: '{count} cases vers le sud' },
    ar: { one: 'مُرَبَّعًا وَاحِدًا جَنُوبًا', two: 'مُرَبَّعَيْنِ جَنُوبًا', few: '{count} مُرَبَّعَاتٍ جَنُوبًا', other: '{count} مُرَبَّعًا جَنُوبًا' },
  }),
  west: definePlural('treasure.west', {
    en: { one: '1 square west', other: '{count} squares west' },
    fr: { one: '1 case vers l’ouest', other: '{count} cases vers l’ouest' },
    ar: { one: 'مُرَبَّعًا وَاحِدًا غَرْبًا', two: 'مُرَبَّعَيْنِ غَرْبًا', few: '{count} مُرَبَّعَاتٍ غَرْبًا', other: '{count} مُرَبَّعًا غَرْبًا' },
  }),
};

/** With their article, and in Arabic as they sound after "from" and "the meeting of". */
export const PLACES: Record<LandmarkId | SymbolId, Phrase> = defineStrings('treasure.places', {
  palm: { en: 'the palm tree', fr: 'le palmier', ar: 'النَّخْلَةِ' },
  hut: { en: 'the hut', fr: 'la cabane', ar: 'الْكُوخِ' },
  volcano: { en: 'the volcano', fr: 'le volcan', ar: 'الْبُرْكَانِ' },
  lighthouse: { en: 'the lighthouse', fr: 'le phare', ar: 'الْمَنَارَةِ' },
  ship: { en: 'the ship', fr: 'le bateau', ar: 'السَّفِينَةِ' },
  rock: { en: 'the rock', fr: 'le rocher', ar: 'الصَّخْرَةِ' },
  shell: { en: 'the shell', fr: 'le coquillage', ar: 'الصَّدَفَةِ' },
  crab: { en: 'the crab', fr: 'le crabe', ar: 'السَّلَطْعُونِ' },
  starfish: { en: 'the starfish', fr: 'l’étoile de mer', ar: 'نَجْمَةِ الْبَحْرِ' },
  anchor: { en: 'the anchor', fr: 'l’ancre', ar: 'الْمِرْسَاةِ' },
  leaf: { en: 'the leaf', fr: 'la feuille', ar: 'الْوَرَقَةِ' },
  sun: { en: 'the sun', fr: 'le soleil', ar: 'الشَّمْسِ' },
  coconut: { en: 'the coconut', fr: 'la noix de coco', ar: 'جَوْزَةِ الْهِنْدِ' },
  moon: { en: 'the moon', fr: 'la lune', ar: 'الْقَمَرِ' },
});

/** The columns of a map with letters, from the left. */
export const LETTERS: readonly Phrase[] = Object.values(
  defineStrings('treasure.letters', {
    a: { en: 'A', fr: 'A', ar: 'أ' }, b: { en: 'B', fr: 'B', ar: 'ب' }, c: { en: 'C', fr: 'C', ar: 'ج' }, d: { en: 'D', fr: 'D', ar: 'د' },
    e: { en: 'E', fr: 'E', ar: 'هـ' }, f: { en: 'F', fr: 'F', ar: 'و' }, g: { en: 'G', fr: 'G', ar: 'ز' }, h: { en: 'H', fr: 'H', ar: 'ح' },
  }),
);
/** How their names sound. */
export const LETTER_NAMES: readonly Phrase[] = Object.values(
  defineStrings('treasure.letter-names', {
    a: { en: 'A', fr: 'A', ar: 'أَلِف' }, b: { en: 'B', fr: 'B', ar: 'بَاء' }, c: { en: 'C', fr: 'C', ar: 'جِيم' }, d: { en: 'D', fr: 'D', ar: 'دَال' },
    e: { en: 'E', fr: 'E', ar: 'هَاء' }, f: { en: 'F', fr: 'F', ar: 'وَاو' }, g: { en: 'G', fr: 'G', ar: 'زَاي' }, h: { en: 'H', fr: 'H', ar: 'حَاء' },
  }),
);

/** On paper. */
export const PAPER = defineStrings('treasure.paper', {
  symbols: { en: 'Draw a cross where the two signs meet.', fr: 'Dessine une croix là où les deux signes se croisent.', ar: 'نَرْسُمُ عَلَامَةً حَيْثُ يَلْتَقِي الرَّمْزَان.' },
  letters: { en: 'Draw a cross in this square. Then write where the treasures are.', fr: 'Dessine une croix dans cette case. Puis écris où sont les trésors.', ar: 'نَرْسُمُ عَلَامَةً فِي هٰذَا الْمُرَبَّعِ، ثُمَّ نَكْتُبُ أَيْنَ الْكُنُوز.' },
  ways: { en: 'Draw every way. Write its number where it ends.', fr: 'Dessine chaque chemin. Écris son numéro à l’arrivée.', ar: 'نَرْسُمُ كُلَّ طَرِيقٍ، وَنَكْتُبُ رَقْمَهُ عِنْدَ نِهَايَتِه.' },
  /* These ways hang together: each begins where the last one has ended. */
  chain: {
    en: 'Draw way 1 from the circle, and go on from there with the next one. Write its number where every way ends.',
    fr: 'Dessine le chemin 1 à partir du rond, puis continue de là avec le suivant. Écris le numéro de chaque chemin à l’arrivée.',
    ar: 'نَرْسُمُ الطَّرِيقَ 1 مِنَ الدَّائِرَةِ، وَمِنْ نِهَايَتِهِ نُتَابِعُ الطَّرِيقَ التَّالِي. نَكْتُبُ رَقْمَ كُلِّ طَرِيقٍ عِنْدَ نِهَايَتِه.',
  },
});
