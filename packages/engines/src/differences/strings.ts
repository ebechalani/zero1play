import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('differences', {
  /** The two pictures, for whoever plays with a screen reader. */
  first: { en: 'First picture', fr: 'Première image', ar: 'الصُّورَةُ الْأُولَى' },
  second: { en: 'Second picture', fr: 'Deuxième image', ar: 'الصُّورَةُ الثَّانِيَة' },
  /** Marks how far the child has come. */
  progress: { en: 'Found: {n} of {count}', fr: 'Trouvé : {n} sur {count}', ar: 'وَجَدْنَا {n} مِنْ {count}' },
  place: { en: 'Place {n}: {name}', fr: 'Endroit {n} : {name}', ar: 'الْمَكَانُ {n}: {name}' },
  versus: { en: 'Place {n}: {name}, and in the other picture: {other}', fr: 'Endroit {n} : {name}, et dans l’autre image : {other}', ar: 'الْمَكَانُ {n}: {name}، وَفِي الصُّورَةِ الْأُخْرَى: {other}' },
  empty: { en: 'nothing', fr: 'rien', ar: 'لَا شَيْء' },
  turned: { en: '{name}, turned around', fr: '{name}, dans l’autre sens', ar: '{name} بِاتِّجَاهٍ آخَر' },
  colored: { en: '{name}, in another colour', fr: '{name}, d’une autre couleur', ar: '{name} بِلَوْنٍ آخَر' },
  smaller: { en: '{name}, smaller', fr: '{name}, en plus petit', ar: '{name} بِحَجْمٍ أَصْغَر' },
  moved: { en: '{name}, somewhere else', fr: '{name}, ailleurs', ar: '{name} فِي مَكَانٍ آخَر' },

  gone: { en: 'Yes! Only one picture has it: {name}.', fr: 'Oui ! Une seule image l’a : {name}.', ar: 'نَعَمْ! هٰذَا فِي صُورَةٍ وَاحِدَةٍ فَقَطْ: {name}.' },
  found: { en: 'Yes! That is different: {name}.', fr: 'Oui ! C’est différent : {name}.', ar: 'نَعَمْ! هٰذَا مُخْتَلِفٌ: {name}.' },
  same: { en: 'It is the same in both pictures.', fr: 'C’est pareil dans les deux images.', ar: 'هٰذَا هُوَ نَفْسُهُ فِي الصُّورَتَيْن.' },

  detail: { en: 'A piece of the picture, enlarged', fr: 'Un morceau de l’image, agrandi', ar: 'جُزْءٌ مُكَبَّرٌ مِنَ الصُّورَة' },
  picture: { en: 'The whole picture', fr: 'L’image entière', ar: 'الصُّورَةُ كُلُّهَا' },
  here: { en: 'Yes, it is here: {name}.', fr: 'Oui, c’est ici : {name}.', ar: 'نَعَمْ، إِنَّهُ هُنَا: {name}.' },
  notHere: { en: 'Not here. Let us look somewhere else.', fr: 'Pas ici. Cherchons ailleurs.', ar: 'لَيْسَ هُنَا. لِنَبْحَثْ فِي مَكَانٍ آخَر.' },

  /** On paper. */
  paperTwo: { en: 'Circle what is different in the lower picture.', fr: 'Entoure ce qui est différent dans l’image du bas.', ar: 'نَرْسُمُ دَائِرَةً حَوْلَ كُلِّ اخْتِلَافٍ فِي الصُّورَةِ السُّفْلَى.' },
  paperCount: { en: 'Colour a circle for each one you find:', fr: 'Colorie un rond à chaque fois que tu trouves :', ar: 'نُلَوِّنُ دَائِرَةً كُلَّمَا وَجَدْنَا اخْتِلَافًا:' },
  paperDetail: { en: 'Where is the small piece? Circle the place in the picture.', fr: 'Où est le petit morceau ? Entoure l’endroit dans l’image.', ar: 'أَيْنَ الْجُزْءُ الصَّغِير؟ نَرْسُمُ دَائِرَةً حَوْلَ مَكَانِهِ فِي الصُّورَة.' },
});
