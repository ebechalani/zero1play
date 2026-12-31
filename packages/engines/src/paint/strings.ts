import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('paint', {
  /* Tools */
  paint: { en: 'Thick paint', fr: 'Peinture épaisse', ar: 'طِلَاءٌ سَمِيك' },
  crayon: { en: 'Crayon', fr: 'Crayon', ar: 'قَلَمُ تَلْوِين' },
  spray: { en: 'Spray can', fr: 'Bombe de peinture', ar: 'بَخَّاخُ أَلْوَان' },
  rainbow: { en: 'Rainbow brush', fr: 'Pinceau arc-en-ciel', ar: 'فُرْشَاةُ قَوْسِ قُزَح' },
  fill: { en: 'Fill with colour', fr: 'Remplir de couleur', ar: 'مَلْءٌ بِاللَّوْن' },
  shapes: { en: 'Shape: {shape}. Press again for another one', fr: 'Forme : {shape}. Appuie encore pour en changer', ar: 'شَكْل: {shape}. نَضْغَطُ مَرَّةً أُخْرَى لِنُغَيِّرَه' },
  stamps: { en: 'Stamps', fr: 'Tampons', ar: 'أَخْتَام' },
  eraser: { en: 'Eraser', fr: 'Gomme', ar: 'مِمْحَاة' },
  toolbox: { en: 'Tools', fr: 'Outils', ar: 'اَلْأَدَوَات' },
  colors: { en: 'Colours', fr: 'Couleurs', ar: 'اَلْأَلْوَان' },
  buttons: { en: 'Buttons', fr: 'Boutons', ar: 'اَلْأَزْرَار' },

  /* Shapes and stamps that belong to the game */
  circle: { en: 'Circle', fr: 'Cercle', ar: 'دَائِرَة' },
  square: { en: 'Square', fr: 'Carré', ar: 'مُرَبَّع' },
  triangle: { en: 'Triangle', fr: 'Triangle', ar: 'مُثَلَّث' },
  star: { en: 'Star', fr: 'Étoile', ar: 'نَجْمَة' },
  heart: { en: 'Heart', fr: 'Cœur', ar: 'قَلْب' },
  flower: { en: 'Flower', fr: 'Fleur', ar: 'زَهْرَة' },
  sun: { en: 'Sun', fr: 'Soleil', ar: 'شَمْس' },
  balloon: { en: 'Balloon', fr: 'Ballon', ar: 'بَالُون' },
  zero: { en: 'Zero', fr: 'Zéro', ar: 'زِيرُو' },
  one: { en: 'One', fr: 'One', ar: 'وَنْ' },

  /* Buttons */
  thin: { en: 'Thin line. Press for a thicker one', fr: 'Trait fin. Appuie pour un trait plus épais', ar: 'خَطٌّ رَفِيع. نَضْغَطُ لِخَطٍّ أَسْمَك' },
  medium: { en: 'Medium line. Press for a thicker one', fr: 'Trait moyen. Appuie pour un trait plus épais', ar: 'خَطٌّ مُتَوَسِّط. نَضْغَطُ لِخَطٍّ أَسْمَك' },
  thick: { en: 'Thick line. Press for a thin one', fr: 'Trait épais. Appuie pour un trait fin', ar: 'خَطٌّ سَمِيك. نَضْغَطُ لِخَطٍّ رَفِيع' },
  undo: { en: 'Undo', fr: 'Annuler', ar: 'تَرَاجُع' },
  fresh: { en: 'A new sheet', fr: 'Une nouvelle feuille', ar: 'وَرَقَةٌ جَدِيدَة' },
  clean: { en: 'Take all colours away', fr: 'Enlever toutes les couleurs', ar: 'إِزَالَةُ كُلِّ الْأَلْوَان' },
  paper: { en: 'Another paper', fr: 'Un autre papier', ar: 'وَرَقَةٌ أُخْرَى' },
  done: { en: 'My picture is ready', fr: 'Mon dessin est prêt', ar: 'لَوْحَتِي جَاهِزَة' },
  empty: { en: 'The sheet is still empty.', fr: 'La feuille est encore vide.', ar: 'اَلْوَرَقَةُ مَا زَالَتْ فَارِغَة.' },
  framed: { en: 'Your picture hangs in its frame.', fr: 'Ton dessin est dans son cadre.', ar: 'اَللَّوْحَةُ الْآنَ فِي إِطَارِهَا.' },

  /* The sheet */
  sheet: {
    en: 'Sheet of paper. The arrow keys move the brush, the space bar puts it down and lifts it.',
    fr: 'Feuille de papier. Les flèches déplacent le pinceau, la barre d’espace le pose et le lève.',
    ar: 'وَرَقَةُ رَسْم. نُحَرِّكُ الْفُرْشَاةَ بِالْأَسْهُم، وَنَضَعُهَا وَنَرْفَعُهَا بِمِفْتَاحِ الْمَسَافَة.',
  },
  down: { en: 'The brush paints.', fr: 'Le pinceau peint.', ar: 'اَلْفُرْشَاةُ تَرْسُمُ.' },
  up: { en: 'The brush is lifted.', fr: 'Le pinceau est levé.', ar: 'اَلْفُرْشَاةُ مَرْفُوعَة.' },

  /* Colouring in */
  picture: { en: '{name}. The arrow keys walk from field to field, Enter colours a field.', fr: '{name}. Les flèches vont de case en case, Entrée colorie une case.', ar: '{name}. نَنْتَقِلُ بَيْنَ الْأَجْزَاءِ بِالْأَسْهُم، وَنُلَوِّنُ بِمِفْتَاحِ الْإِدْخَال.' },
  field: { en: 'Field {n} of {count}: {color}', fr: 'Case {n} sur {count} : {color}', ar: 'اَلْجُزْءُ {n} مِنْ {count}: {color}' },
  blank: { en: 'not coloured yet', fr: 'pas encore coloriée', ar: 'بِلَا لَوْن' },
  album: { en: 'Choose another picture', fr: 'Choisir un autre dessin', ar: 'اِخْتِيَارُ صُورَةٍ أُخْرَى' },
  close: { en: 'Close', fr: 'Fermer', ar: 'إِغْلَاق' },
  plain: { en: 'Plain colour', fr: 'Couleur unie', ar: 'لَوْنٌ سَادَة' },
  dots: { en: 'With dots', fr: 'À pois', ar: 'مُنَقَّط' },
  stripes: { en: 'With stripes', fr: 'À rayures', ar: 'مُخَطَّط' },
  hearts: { en: 'With little hearts', fr: 'Avec des petits cœurs', ar: 'بِقُلُوبٍ صَغِيرَة' },

  /* The wheels */
  wheel: { en: 'Wheel with {n} teeth', fr: 'Roue à {n} dents', ar: 'عَجَلَة، عَدَدُ أَسْنَانِهَا {n}' },
  wheels: { en: 'Wheels', fr: 'Roues', ar: 'اَلْعَجَلَات' },
  hole: { en: 'Hole {n} of {count}. Press for the next one', fr: 'Trou {n} sur {count}. Appuie pour le suivant', ar: 'اَلثُّقْبُ {n} مِنْ {count}. نَضْغَطُ لِلثُّقْبِ التَّالِي' },
  play: { en: 'Turn the wheel', fr: 'Faire tourner la roue', ar: 'تَدْوِيرُ الْعَجَلَة' },
  stop: { en: 'Stop the wheel', fr: 'Arrêter la roue', ar: 'إِيقَافُ الْعَجَلَة' },
  ring: { en: 'The wheel in its ring. The left and right arrow keys turn it, the space bar lets it run.', fr: 'La roue dans son anneau. Les flèches gauche et droite la font tourner, la barre d’espace la lance.', ar: 'اَلْعَجَلَةُ فِي حَلْقَتِهَا. نُدِيرُهَا بِالسَّهْمَيْنِ يَمِينًا وَيَسَارًا، وَمِفْتَاحُ الْمَسَافَةِ يَجْعَلُهَا تَدُور.' },
  closed: { en: 'The line has found its beginning.', fr: 'La ligne a retrouvé son début.', ar: 'عَادَ الْخَطُّ إِلَى بِدَايَتِه.' },

  /* Paper */
  colorPaper: { en: 'Colour the picture.', fr: 'Colorie le dessin.', ar: 'نُلَوِّنُ الصُّورَة.' },
  mirrorPaper: { en: 'The dotted line is a mirror. Draw the other half.', fr: 'La ligne pointillée est un miroir. Dessine l’autre moitié.', ar: 'اَلْخَطُّ الْمُنَقَّطُ مِرْآة. نَرْسُمُ النِّصْفَ الْآخَر.' },
});
