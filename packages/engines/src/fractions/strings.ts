import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('fractions', {
  ready: { en: 'Ready!', fr: 'C’est prêt !', ar: 'جَاهِز!' },
  sayIt: { en: 'Hear the fraction: {name}', fr: 'Écouter la fraction : {name}', ar: 'لِنَسْمَعِ الْكَسْر: {name}' },
  sayNumber: { en: 'Hear the number: {name}', fr: 'Écouter le nombre : {name}', ar: 'لِنَسْمَعِ الْعَدَد: {name}' },
  sameTitle: { en: 'Which two are the same amount?', fr: 'Lesquelles sont égales ?', ar: 'أَيُّ اثْنَيْنِ مُتَسَاوِيَان؟' },
  moreTitle: { en: 'Which one is the most?', fr: 'Où y en a-t-il le plus ?', ar: 'أَيُّهَا الْأَكْبَر؟' },
  sameAs: { en: '{one} is as much as {other}.', fr: '{one}, c’est autant que {other}.', ar: '{one} تُسَاوِي {other}.' },

  /* Heard by children who use a screen reader. */
  part: { en: 'Part {n} of {count}', fr: 'Part {n} sur {count}', ar: 'الْجُزْءُ {n} مِنْ {count}' },
  whole: { en: 'Whole {n}', fr: 'Unité {n}', ar: 'الْوَاحِدُ {n}' },
  picture: { en: '{n} of {count} equal parts are coloured.', fr: '{n} parts égales sur {count} sont coloriées.', ar: '{n} مِنْ {count} أَجْزَاءٍ مُتَسَاوِيَةٍ مُلَوَّنَة.' },
  above: { en: 'Number above', fr: 'Nombre du haut', ar: 'الْعَدَدُ فِي الْأَعْلَى' },
  below: { en: 'Number below', fr: 'Nombre du bas', ar: 'الْعَدَدُ فِي الْأَسْفَل' },
  ones: { en: 'Whole bars', fr: 'Barres entières', ar: 'الْقَوَالِبُ الْكَامِلَة' },
  tenths: { en: 'Slices', fr: 'Tranches', ar: 'الشَّرَائِح' },
  up: { en: 'One more', fr: 'Un de plus', ar: 'وَاحِدٌ أَكْثَر' },
  down: { en: 'One less', fr: 'Un de moins', ar: 'وَاحِدٌ أَقَلّ' },
  made: { en: 'So far: {name}', fr: 'Pour l’instant : {name}', ar: 'حَتَّى الْآن: {name}' },
  shown: { en: 'The answer: {name}', fr: 'La réponse : {name}', ar: 'الْجَوَاب: {name}' },
  bars: { en: '{n} whole bars and {count} slices', fr: '{n} barres entières et {count} tranches', ar: 'الْقَوَالِب: {n}، الشَّرَائِح: {count}' },
  addWhole: { en: 'A whole bar', fr: 'Une barre entière', ar: 'قَالَبٌ كَامِل' },
  addSlice: { en: 'One slice', fr: 'Une tranche', ar: 'شَرِيحَةٌ وَاحِدَة' },
  tray: { en: 'The tray', fr: 'Le plateau', ar: 'الصِّينِيَّة' },
  howToLay: { en: 'Press Enter to put it on the tray.', fr: 'Appuie sur Entrée pour poser sur le plateau.', ar: 'نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ لِنَضَعَهَا عَلَى الصِّينِيَّة.' },
  takeBack: { en: 'Take one back', fr: 'En reprendre une', ar: 'إِرْجَاعُ وَاحِدَة' },
  moveOver: { en: 'Move one over', fr: 'En déplacer une', ar: 'نَقْلُ وَاحِدَة' },
});

/** What to do with a pencil. */
export const PAPER = defineStrings('fractions.paper', {
  make: { en: 'Colour as many parts as the fraction says.', fr: 'Colorie autant de parts que le dit la fraction.', ar: 'نُلَوِّنُ الْأَجْزَاءَ كَمَا يَقُولُ الْكَسْر.' },
  name: { en: 'Which part is grey? Write the fraction.', fr: 'Quelle part est grise ? Écris la fraction.', ar: 'مَا الْجُزْءُ الرَّمَادِيّ؟ نَكْتُبُ الْكَسْر.' },
  same: { en: 'Tick the two that are the same amount.', fr: 'Coche les deux qui sont égales.', ar: 'نَضَعُ عَلَامَةً تَحْتَ الِاثْنَيْنِ الْمُتَسَاوِيَيْن.' },
  more: { en: 'Tick the one that is the most.', fr: 'Coche celle qui est la plus grande.', ar: 'نَضَعُ عَلَامَةً تَحْتَ الْأَكْبَر.' },
  both: { en: 'Look at the sign: tick the two that are the same (=), or the one that is the most (>).', fr: 'Regarde le signe : coche les deux qui sont égales (=), ou la plus grande (>).', ar: 'نَنْظُرُ إِلَى الْإِشَارَة: نَضَعُ عَلَامَةً تَحْتَ الِاثْنَيْنِ الْمُتَسَاوِيَيْنِ (=)، أَوْ تَحْتَ الْأَكْبَرِ (>).' },
  tenths: { en: 'A full bar has ten slices. Colour the number, or write how much is grey.', fr: 'Une barre entière a dix tranches. Colorie le nombre, ou écris combien est gris.', ar: 'فِي الْقَالَبِ الْكَامِلِ عَشْرُ شَرَائِح. نُلَوِّنُ الْعَدَد، أَوْ نَكْتُبُ كَمْ مِنْهُ رَمَادِيّ.' },
  sums: { en: 'Calculate. The bars help: ten slices are one whole.', fr: 'Calcule. Les barres t’aident : dix tranches font une unité.', ar: 'نَحْسُبُ. الْقَوَالِبُ تُسَاعِدُنَا: عَشْرُ شَرَائِحَ هِيَ وَاحِدٌ كَامِل.' },
});
