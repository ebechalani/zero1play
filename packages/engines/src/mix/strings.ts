import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('mix', {
  /* Said and shown while children mix. */
  same: { en: 'The same colour!', fr: 'La même couleur !', ar: 'اللَّوْنُ نَفْسُه!' },
  near: { en: 'Very close!', fr: 'Tout près !', ar: 'اِقْتَرَبْنَا كَثِيرًا!' },
  closer: { en: 'Closer!', fr: 'Tu te rapproches !', ar: 'نَحْنُ نَقْتَرِب!' },
  far: { en: 'Not yet!', fr: 'Pas encore !', ar: 'لَيْسَ بَعْد!' },
  full: { en: 'The palette is full. Wipe it clean!', fr: 'La palette est pleine. Un coup d’éponge !', ar: 'اِمْتَلَأَتِ اللَّوْحَة. لِنَمْسَحْهَا بِالْإِسْفَنْجَة!' },
  made: { en: 'Here it is: {color}!', fr: 'Et voilà : {color} !', ar: 'هَا هُوَ اللَّوْن: {color}!' },

  orangePaint: { en: 'Red and yellow make orange!', fr: 'Le rouge et le jaune donnent de l’orange !', ar: 'الْأَحْمَرُ وَالْأَصْفَرُ يُعْطِيَانِ الْبُرْتُقَالِيّ!' },
  greenPaint: { en: 'Yellow and blue make green!', fr: 'Le jaune et le bleu donnent du vert !', ar: 'الْأَصْفَرُ وَالْأَزْرَقُ يُعْطِيَانِ الْأَخْضَر!' },
  violetPaint: { en: 'Red and blue make purple!', fr: 'Le rouge et le bleu donnent du violet !', ar: 'الْأَحْمَرُ وَالْأَزْرَقُ يُعْطِيَانِ الْبَنَفْسَجِيّ!' },
  pinkPaint: { en: 'Red and white make pink!', fr: 'Le rouge et le blanc donnent du rose !', ar: 'الْأَحْمَرُ وَالْأَبْيَضُ يُعْطِيَانِ الْوَرْدِيّ!' },
  lightYellowPaint: { en: 'Yellow and white make light yellow!', fr: 'Le jaune et le blanc donnent du jaune clair !', ar: 'الْأَصْفَرُ وَالْأَبْيَضُ يُعْطِيَانِ الْأَصْفَرَ الْفَاتِح!' },
  lightBluePaint: { en: 'Blue and white make light blue!', fr: 'Le bleu et le blanc donnent du bleu clair !', ar: 'الْأَزْرَقُ وَالْأَبْيَضُ يُعْطِيَانِ الْأَزْرَقَ الْفَاتِح!' },
  darkRedPaint: { en: 'Red and black make dark red!', fr: 'Le rouge et le noir donnent du rouge foncé !', ar: 'الْأَحْمَرُ وَالْأَسْوَدُ يُعْطِيَانِ الْأَحْمَرَ الدَّاكِن!' },
  olivePaint: { en: 'Yellow and black make olive green!', fr: 'Le jaune et le noir donnent du vert olive !', ar: 'الْأَصْفَرُ وَالْأَسْوَدُ يُعْطِيَانِ الْأَخْضَرَ الزَّيْتُونِيّ!' },
  darkBluePaint: { en: 'Blue and black make dark blue!', fr: 'Le bleu et le noir donnent du bleu foncé !', ar: 'الْأَزْرَقُ وَالْأَسْوَدُ يُعْطِيَانِ الْأَزْرَقَ الدَّاكِن!' },
  greyPaint: { en: 'White and black make grey!', fr: 'Le blanc et le noir donnent du gris !', ar: 'الْأَبْيَضُ وَالْأَسْوَدُ يُعْطِيَانِ الرَّمَادِيّ!' },
  yellowLight: { en: 'Red light and green light make yellow!', fr: 'La lumière rouge et la lumière verte donnent du jaune !', ar: 'الضَّوْءُ الْأَحْمَرُ وَالضَّوْءُ الْأَخْضَرُ يُعْطِيَانِ الْأَصْفَر!' },
  turquoiseLight: { en: 'Green light and blue light make turquoise!', fr: 'La lumière verte et la lumière bleue donnent du turquoise !', ar: 'الضَّوْءُ الْأَخْضَرُ وَالضَّوْءُ الْأَزْرَقُ يُعْطِيَانِ الْفَيْرُوزِيّ!' },
  pinkLight: { en: 'Red light and blue light make bright pink!', fr: 'La lumière rouge et la lumière bleue donnent du rose vif !', ar: 'الضَّوْءُ الْأَحْمَرُ وَالضَّوْءُ الْأَزْرَقُ يُعْطِيَانِ الْوَرْدِيّ!' },
  whiteLight: { en: 'What a surprise! All three lights together make white!', fr: 'Quelle surprise ! Les trois lumières ensemble donnent du blanc !', ar: 'يَا لَلْمُفَاجَأَة! الْأَضْوَاءُ الثَّلَاثَةُ مَعًا تُعْطِي الْأَبْيَض!' },

  /* What there is to touch. */
  tube: { en: 'A drop of paint: {color}', fr: 'Une goutte de peinture : {color}', ar: 'قَطْرَةُ طِلَاء: {color}' },
  takeBack: { en: 'Take a drop away: {color}, {count}', fr: 'Retirer une goutte : {color}, {count}', ar: 'إِزَالَةُ قَطْرَة: {color}، {count}' },
  stir: { en: 'Stir the paint', fr: 'Remuer la peinture', ar: 'تَحْرِيكُ الطِّلَاء' },
  wipe: { en: 'Wipe the palette clean', fr: 'Essuyer la palette', ar: 'مَسْحُ اللَّوْحَة' },
  lamp: { en: 'Spotlight: {color}', fr: 'Projecteur : {color}', ar: 'الضَّوْء: {color}' },
  brighter: { en: 'Brighter: {color}', fr: 'Plus de lumière : {color}', ar: 'ضَوْءٌ أَقْوَى: {color}' },
  dimmer: { en: 'Dimmer: {color}', fr: 'Moins de lumière : {color}', ar: 'ضَوْءٌ أَضْعَف: {color}' },

  /* For screen readers. */
  goal: { en: 'The colour to make: {color}.', fr: 'La couleur à trouver : {color}.', ar: 'اللَّوْنُ الْمَطْلُوب: {color}.' },
  mixture: { en: 'Now it is {color}. {close}', fr: 'Maintenant, c’est : {color}. {close}', ar: 'اللَّوْنُ الْآن: {color}. {close}' },
  drops: { en: 'Drops on the palette: {list}', fr: 'Gouttes sur la palette : {list}', ar: 'الْقَطَرَاتُ عَلَى اللَّوْحَة: {list}' },
  clean: { en: 'The palette is clean.', fr: 'La palette est propre.', ar: 'اللَّوْحَةُ نَظِيفَة.' },
});

/** The first hint: what is missing, or what there is too much of. */
export const MORE = defineStrings('mix-hints', {
  moreRed: { en: 'Add a little red.', fr: 'Ajoute un peu de rouge.', ar: 'نُضِيفُ قَلِيلًا مِنَ الْأَحْمَر.' },
  moreYellow: { en: 'Add a little yellow.', fr: 'Ajoute un peu de jaune.', ar: 'نُضِيفُ قَلِيلًا مِنَ الْأَصْفَر.' },
  moreBlue: { en: 'Add a little blue.', fr: 'Ajoute un peu de bleu.', ar: 'نُضِيفُ قَلِيلًا مِنَ الْأَزْرَق.' },
  moreWhite: { en: 'Add a little white.', fr: 'Ajoute un peu de blanc.', ar: 'نُضِيفُ قَلِيلًا مِنَ الْأَبْيَض.' },
  moreBlack: { en: 'Add a little black.', fr: 'Ajoute un peu de noir.', ar: 'نُضِيفُ قَلِيلًا مِنَ الْأَسْوَد.' },
  lessRed: { en: 'A little less red.', fr: 'Un peu moins de rouge.', ar: 'نُنْقِصُ قَلِيلًا مِنَ الْأَحْمَر.' },
  lessYellow: { en: 'A little less yellow.', fr: 'Un peu moins de jaune.', ar: 'نُنْقِصُ قَلِيلًا مِنَ الْأَصْفَر.' },
  lessBlue: { en: 'A little less blue.', fr: 'Un peu moins de bleu.', ar: 'نُنْقِصُ قَلِيلًا مِنَ الْأَزْرَق.' },
  lessWhite: { en: 'A little less white.', fr: 'Un peu moins de blanc.', ar: 'نُنْقِصُ قَلِيلًا مِنَ الْأَبْيَض.' },
  lessBlack: { en: 'A little less black.', fr: 'Un peu moins de noir.', ar: 'نُنْقِصُ قَلِيلًا مِنَ الْأَسْوَد.' },
  moreRedLight: { en: 'A little more red light.', fr: 'Un peu plus de lumière rouge.', ar: 'نَحْتَاجُ إِلَى ضَوْءٍ أَحْمَرَ أَقْوَى.' },
  moreGreenLight: { en: 'A little more green light.', fr: 'Un peu plus de lumière verte.', ar: 'نَحْتَاجُ إِلَى ضَوْءٍ أَخْضَرَ أَقْوَى.' },
  moreBlueLight: { en: 'A little more blue light.', fr: 'Un peu plus de lumière bleue.', ar: 'نَحْتَاجُ إِلَى ضَوْءٍ أَزْرَقَ أَقْوَى.' },
  lessRedLight: { en: 'A little less red light.', fr: 'Un peu moins de lumière rouge.', ar: 'نَحْتَاجُ إِلَى ضَوْءٍ أَحْمَرَ أَضْعَف.' },
  lessGreenLight: { en: 'A little less green light.', fr: 'Un peu moins de lumière verte.', ar: 'نَحْتَاجُ إِلَى ضَوْءٍ أَخْضَرَ أَضْعَف.' },
  lessBlueLight: { en: 'A little less blue light.', fr: 'Un peu moins de lumière bleue.', ar: 'نَحْتَاجُ إِلَى ضَوْءٍ أَزْرَقَ أَضْعَف.' },
  stirNow: { en: 'Now we stir!', fr: 'Maintenant, on remue !', ar: 'الْآنَ نُحَرِّكُ الْأَلْوَان!' },
});

/** The names of colours, as they stand on tubes, on the pot and in sentences. */
export const COLORS = defineStrings('mix-colors', {
  red: { en: 'red', fr: 'rouge', ar: 'أَحْمَر' },
  darkRed: { en: 'dark red', fr: 'rouge foncé', ar: 'أَحْمَرُ دَاكِن' },
  orange: { en: 'orange', fr: 'orange', ar: 'بُرْتُقَالِيّ' },
  peach: { en: 'light orange', fr: 'orange clair', ar: 'بُرْتُقَالِيٌّ فَاتِح' },
  yellow: { en: 'yellow', fr: 'jaune', ar: 'أَصْفَر' },
  lightYellow: { en: 'light yellow', fr: 'jaune clair', ar: 'أَصْفَرُ فَاتِح' },
  olive: { en: 'olive green', fr: 'vert olive', ar: 'أَخْضَرُ زَيْتُونِيّ' },
  lightGreen: { en: 'light green', fr: 'vert clair', ar: 'أَخْضَرُ فَاتِح' },
  green: { en: 'green', fr: 'vert', ar: 'أَخْضَر' },
  darkGreen: { en: 'dark green', fr: 'vert foncé', ar: 'أَخْضَرُ دَاكِن' },
  turquoise: { en: 'turquoise', fr: 'turquoise', ar: 'فَيْرُوزِيّ' },
  lightBlue: { en: 'light blue', fr: 'bleu clair', ar: 'أَزْرَقُ فَاتِح' },
  blue: { en: 'blue', fr: 'bleu', ar: 'أَزْرَق' },
  darkBlue: { en: 'dark blue', fr: 'bleu foncé', ar: 'أَزْرَقُ دَاكِن' },
  violet: { en: 'purple', fr: 'violet', ar: 'بَنَفْسَجِيّ' },
  darkViolet: { en: 'dark purple', fr: 'violet foncé', ar: 'بَنَفْسَجِيٌّ دَاكِن' },
  lilac: { en: 'light purple', fr: 'mauve', ar: 'بَنَفْسَجِيٌّ فَاتِح' },
  pink: { en: 'pink', fr: 'rose', ar: 'وَرْدِيّ' },
  brown: { en: 'brown', fr: 'marron', ar: 'بُنِّيّ' },
  beige: { en: 'beige', fr: 'beige', ar: 'بِيج' },
  white: { en: 'white', fr: 'blanc', ar: 'أَبْيَض' },
  grey: { en: 'grey', fr: 'gris', ar: 'رَمَادِيّ' },
  darkGrey: { en: 'dark grey', fr: 'gris foncé', ar: 'رَمَادِيٌّ دَاكِن' },
  black: { en: 'black', fr: 'noir', ar: 'أَسْوَد' },
});

export const PAPER = defineStrings('mix-paper', {
  todo: {
    en: 'Paint the circles. Which colour appears where they overlap? Write its name.',
    fr: 'Peins les ronds. Quelle couleur apparaît là où ils se croisent ? Écris son nom.',
    ar: 'نُلَوِّنُ الدَّوَائِر. أَيُّ لَوْنٍ يَظْهَرُ حَيْثُ تَتَقَاطَع؟ نَكْتُبُ اسْمَه.',
  },
  drops: {
    en: 'Mix these drops of paint. Paint the big drop with your colour and write its name.',
    fr: 'Mélange ces gouttes de peinture. Peins la grosse goutte avec ta couleur et écris son nom.',
    ar: 'نَمْزُجُ هٰذِهِ الْقَطَرَاتِ مِنَ الطِّلَاء. نُلَوِّنُ الْقَطْرَةَ الْكَبِيرَةَ وَنَكْتُبُ اسْمَ اللَّوْن.',
  },
});
