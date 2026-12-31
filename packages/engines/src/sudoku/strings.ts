import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('sudoku', {
  board: { en: 'The board, {n} rows', fr: 'La grille, {n} lignes', ar: 'اَللَّوْحُ، عَدَدُ الصُّفُوفِ {n}' },
  place: { en: 'Row {row}, column {column}: {thing}', fr: 'Ligne {row}, colonne {column} : {thing}', ar: 'اَلصَّفُّ {row}، الْعَمُودُ {column}: {thing}' },
  empty: { en: 'empty', fr: 'vide', ar: 'فَارِغ' },
  perhaps: { en: 'perhaps {signs}', fr: 'peut-être {signs}', ar: 'رُبَّمَا {signs}' },
  plus: { en: 'sum {n}', fr: 'somme {n}', ar: 'اَلْمَجْمُوعُ {n}' },
  minus: { en: 'difference {n}', fr: 'différence {n}', ar: 'اَلْفَرْقُ {n}' },
  times: { en: 'product {n}', fr: 'produit {n}', ar: 'حَاصِلُ الضَّرْبِ {n}' },
  signs: { en: 'What we can put in', fr: 'Ce que l’on peut poser', ar: 'مَا يُمْكِنُ أَنْ نَضَعَهُ' },
  eraser: { en: 'Eraser', fr: 'Gomme', ar: 'مِمْحَاة' },
  pencil: { en: 'Small notes', fr: 'Petites notes', ar: 'مُلَاحَظَاتٌ صَغِيرَة' },
  /** Said when something does not fit. */
  twin: { en: 'It is there already.', fr: 'Il y en a déjà un.', ar: 'يُوجَدُ وَاحِدٌ هُنَا.' },
  wanted: { en: 'Together they make {n}.', fr: 'Ensemble, cela doit faire {n}.', ar: 'يَجِبُ أَنْ يَكُونَ النَّاتِجُ {n}.' },
  /** Hints. */
  row: { en: 'Look along this row. What is missing?', fr: 'Regarde cette ligne. Que manque-t-il ?', ar: 'لِنَنْظُرْ إِلَى هٰذَا الصَّفّ. مَاذَا يَنْقُص؟' },
  column: { en: 'Look down this column. What is missing?', fr: 'Regarde cette colonne. Que manque-t-il ?', ar: 'لِنَنْظُرْ إِلَى هٰذَا الْعَمُود. مَاذَا يَنْقُص؟' },
  block: { en: 'Look at this block. What is missing?', fr: 'Regarde ce bloc. Que manque-t-il ?', ar: 'لِنَنْظُرْ إِلَى هٰذَا الْمُرَبَّع. مَاذَا يَنْقُص؟' },
  several: { en: 'Look at everything that glows. What is not there yet?', fr: 'Regarde tout ce qui brille. Que manque-t-il encore ?', ar: 'لِنَنْظُرْ إِلَى كُلِّ مَا يُضِيء. مَاذَا يَنْقُص؟' },
  onlyPlace: { en: 'Here is the only place for this one. Can you see why?', fr: 'Voici la seule place possible. Vois-tu pourquoi ?', ar: 'هٰذَا هُوَ الْمَكَانُ الْوَحِيدُ الْمُمْكِن. لِمَاذَا يَا تُرَى؟' },
  cage: { en: 'Look at this colour and its small number. What fits here?', fr: 'Regarde cette couleur et son petit nombre. Qu’est-ce qui va ici ?', ar: 'لِنَنْظُرْ إِلَى هٰذَا اللَّوْنِ وَعَدَدِهِ الصَّغِير. مَاذَا نَضَعُ هُنَا؟' },
  again: { en: 'Let’s look at this square again.', fr: 'Regardons encore cette case.', ar: 'لِنَنْظُرْ إِلَى هٰذِهِ الْخَانَةِ مَرَّةً أُخْرَى.' },
});

/** The names of our own six signs, in their order. */
export const SHAPES = defineStrings('sudoku-shapes', {
  ring: { en: 'ring', fr: 'anneau', ar: 'حَلْقَة' },
  bar: { en: 'bar', fr: 'bâton', ar: 'عَصًا' },
  heart: { en: 'heart', fr: 'cœur', ar: 'قَلْب' },
  triangle: { en: 'triangle', fr: 'triangle', ar: 'مُثَلَّث' },
  star: { en: 'star', fr: 'étoile', ar: 'نَجْمَة' },
  moon: { en: 'moon', fr: 'lune', ar: 'هِلَال' },
});

export const PAPER = defineStrings('sudoku-paper', {
  pictures: { en: 'Draw what is missing: each picture once in every row, column and block.', fr: 'Dessine ce qui manque : chaque image une seule fois par ligne, colonne et bloc.', ar: 'نَرْسُمُ مَا يَنْقُص: كُلُّ صُورَةٍ مَرَّةً وَاحِدَةً فِي كُلِّ صَفٍّ وَعَمُودٍ وَمُرَبَّع.' },
  shapes: { en: 'Draw what is missing: each shape once in every row, column and block.', fr: 'Dessine ce qui manque : chaque forme une seule fois par ligne, colonne et bloc.', ar: 'نَرْسُمُ مَا يَنْقُص: كُلُّ شَكْلٍ مَرَّةً وَاحِدَةً فِي كُلِّ صَفٍّ وَعَمُودٍ وَمُرَبَّع.' },
  numbers: { en: 'Write the missing numbers: each one once in every row, column and block.', fr: 'Écris les nombres qui manquent : chacun une seule fois par ligne, colonne et bloc.', ar: 'نَكْتُبُ الْأَعْدَادَ النَّاقِصَة: كُلُّ عَدَدٍ مَرَّةً وَاحِدَةً فِي كُلِّ صَفٍّ وَعَمُودٍ وَمُرَبَّع.' },
  sums: { en: 'Each number once in every row and column. The small number is the sum of its group.', fr: 'Chaque nombre une fois par ligne et par colonne. Le petit nombre est la somme de son groupe.', ar: 'كُلُّ عَدَدٍ مَرَّةً وَاحِدَةً فِي كُلِّ صَفٍّ وَعَمُود. وَالْعَدَدُ الصَّغِيرُ هُوَ مَجْمُوعُ مَجْمُوعَتِه.' },
  secrets: { en: 'Each number once in every row and column. The small sign says how to calculate in its group.', fr: 'Chaque nombre une fois par ligne et par colonne. Le petit signe dit comment calculer dans son groupe.', ar: 'كُلُّ عَدَدٍ مَرَّةً وَاحِدَةً فِي كُلِّ صَفٍّ وَعَمُود. وَالْإِشَارَةُ الصَّغِيرَةُ تَقُولُ كَيْفَ نَحْسُبُ فِي الْمَجْمُوعَة.' },
});
