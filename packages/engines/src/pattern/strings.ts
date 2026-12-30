import { defineStrings } from '@zero1/i18n';

/** On the screen there is nothing to read. This is for children who use a screen reader. */
export const S = defineStrings('pattern', {
  row: { en: 'The row', fr: 'La suite', ar: 'اَلصَّفّ' },
  bead: { en: '{n}: {name}', fr: '{n} : {name}', ar: '{n}: {name}' },
  empty: { en: '{n}: empty', fr: '{n} : vide', ar: '{n}: فَارِغ' },
  place: { en: 'place {n}', fr: 'place {n}', ar: 'اَلْمَكَانُ {n}' },
  choices: { en: 'Beads to choose from', fr: 'Perles à choisir', ar: 'خَرَزَاتٌ لِلِاخْتِيَار' },
  howTo: {
    en: 'Press Enter to put it into the ring that is waiting.',
    fr: 'La touche Entrée pose la perle dans l’anneau qui attend.',
    ar: 'مِفْتَاحُ الْإِدْخَالِ يَضَعُ الْخَرَزَةَ فِي الْحَلْقَةِ الَّتِي تَنْتَظِر.',
  },
  waits: { en: 'Place {n} is waiting.', fr: 'La place {n} attend.', ar: 'اَلْمَكَانُ {n} يَنْتَظِر.' },
  waitsFor: { en: 'Place {n} is waiting for this bead: {name}.', fr: 'La place {n} attend cette perle : {name}.', ar: 'اَلْمَكَانُ {n} يَنْتَظِرُ هٰذِهِ الْخَرَزَة: {name}.' },
  lookHere: { en: '{name}, look here', fr: '{name}, regarde ici', ar: '{name}، لِنَنْظُرْ هُنَا' },
  fits: { en: 'Place {n}: {name}. It fits!', fr: 'Place {n} : {name}. C’est ça !', ar: 'اَلْمَكَانُ {n}: {name}. هٰذَا صَحِيح!' },
  whole: { en: 'The row is complete.', fr: 'La suite est complète.', ar: 'اِكْتَمَلَ الصَّفّ.' },
  lookAgain: { en: '{name}. Let us look again.', fr: '{name}. Regardons encore.', ar: '{name}. لِنَنْظُرْ مَرَّةً أُخْرَى.' },
  repeats: { en: 'This comes again and again: {names}.', fr: 'Voici ce qui revient toujours : {names}.', ar: 'هٰذَا مَا يَتَكَرَّرُ دَائِمًا: {names}.' },
});

/** On paper nobody drags anything. */
export const PAPER = defineStrings('pattern.paper', {
  tickNext: { en: 'What comes next? Tick it.', fr: 'Qu’est-ce qui vient après ? Coche la bonne image.', ar: 'مَاذَا يَأْتِي بَعْدَ ذٰلِك؟ نَضَعُ عَلَامَةً بِجَانِبِ الصُّورَةِ الصَّحِيحَة.' },
  tickMissing: { en: 'What is missing? Tick it.', fr: 'Qu’est-ce qui manque ? Coche la bonne image.', ar: 'مَا النَّاقِص؟ نَضَعُ عَلَامَةً بِجَانِبِ الصُّورَةِ الصَّحِيحَة.' },
  drawNext: {
    en: 'What comes next? Draw it into the rings, or write the number of the picture.',
    fr: 'Qu’est-ce qui vient après ? Dessine dans les anneaux, ou écris le numéro de l’image.',
    ar: 'مَاذَا يَأْتِي بَعْدَ ذٰلِك؟ نَرْسُمُهُ دَاخِلَ الْحَلَقَاتِ، أَوْ نَكْتُبُ رَقْمَ الصُّورَة.',
  },
  drawMissing: {
    en: 'What is missing? Draw it into the rings, or write the number of the picture.',
    fr: 'Qu’est-ce qui manque ? Dessine dans les anneaux, ou écris le numéro de l’image.',
    ar: 'مَا النَّاقِص؟ نَرْسُمُهُ دَاخِلَ الْحَلَقَاتِ، أَوْ نَكْتُبُ رَقْمَ الصُّورَة.',
  },
});
