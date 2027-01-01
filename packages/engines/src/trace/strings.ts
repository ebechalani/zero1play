import { defineStrings } from '@zero1/i18n';

/** What the friend says when somebody asks for help. */
export const HINTS = defineStrings('trace.hints', {
  ball: { en: 'Put your finger on the yellow ball and push it along the arrows.', fr: 'Pose ton doigt sur la boule jaune et pousse-la dans le sens des flèches.', ar: 'نَضَعُ الْإِصْبَعَ عَلَى الْكُرَةِ الصَّفْرَاءِ وَنَدْفَعُهَا مَعَ الْأَسْهُم.' },
  dot: { en: 'Tap the yellow ball to make a dot.', fr: 'Touche la boule jaune pour faire un point.', ar: 'نَلْمِسُ الْكُرَةَ الصَّفْرَاءَ لِنَرْسُمَ نُقْطَة.' },
  way: { en: 'Put your finger in the yellow ring and follow the path.', fr: 'Pose ton doigt dans le rond jaune et suis le chemin.', ar: 'نَضَعُ الْإِصْبَعَ فِي الدَّائِرَةِ الصَّفْرَاءِ وَنَتْبَعُ الطَّرِيق.' },
  watch: { en: 'Look how it goes. Then it is your turn.', fr: 'Regarde comment on fait. Ensuite, c’est à toi.', ar: 'نَنْظُرُ كَيْفَ يَكُونُ ذٰلِكَ، ثُمَّ نُكْمِلُ وَحْدَنَا.' },
  model: { en: 'Write over the big model. Follow the arrows.', fr: 'Repasse sur le grand modèle en suivant les flèches.', ar: 'نَكْتُبُ فَوْقَ النَّمُوذَجِ الْكَبِيرِ مَعَ الْأَسْهُم.' },
});

/** What is only heard, by children who use a screen reader. */
export const S = defineStrings('trace', {
  way: { en: 'A path. Hold Enter to walk along it.', fr: 'Un chemin. Garde la touche Entrée enfoncée pour avancer.', ar: 'طَرِيقٌ. نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ لِنَسِيرَ فِيه.' },
  sign: { en: '{name}. Hold Enter to write it.', fr: '{name}. Garde la touche Entrée enfoncée pour écrire.', ar: '{name}. نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ لِنَكْتُب.' },
  stroke: { en: 'Stroke {n} of {count}', fr: 'Trait {n} sur {count}', ar: 'الْخَطُّ {n} مِنْ {count}' },
  done: { en: '{name}. Finished!', fr: '{name}. C’est fini !', ar: '{name}. اِنْتَهَيْنَا!' },
  arrived: { en: 'Arrived!', fr: 'On est arrivé !', ar: 'وَصَلْنَا!' },
  model: { en: 'This is how it looks: {name}', fr: 'Voici le modèle : {name}', ar: 'هٰكَذَا يُكْتَب: {name}' },
  wipe: { en: 'Wipe everything away', fr: 'Tout effacer', ar: 'مَسْحُ كُلِّ شَيْء' },
  ready: { en: 'I am done', fr: 'J’ai fini', ar: 'اِنْتَهَيْت' },
  again: { en: 'Nearly! Look at the model, then write it once more.', fr: 'Presque ! Regarde le modèle, puis écris encore une fois.', ar: 'اِقْتَرَبْنَا! نَنْظُرُ إِلَى النَّمُوذَجِ ثُمَّ نَكْتُبُ مَرَّةً أُخْرَى.' },
});

/** On paper there is a pencil. */
export const PAPER = defineStrings('trace.paper', {
  lines: { en: 'Follow the path with your pencil. Try to stay in the middle.', fr: 'Suis le chemin avec ton crayon. Essaie de rester au milieu.', ar: 'نَتْبَعُ الطَّرِيقَ بِالْقَلَمِ وَنَبْقَى فِي الْوَسَط.' },
  shapes: { en: 'Trace the shape, then draw it yourself.', fr: 'Repasse sur la forme, puis dessine-la sans aide.', ar: 'نُمَرِّرُ الْقَلَمَ فَوْقَ الشَّكْلِ، ثُمَّ نَرْسُمُهُ وَحْدَنَا.' },
  signs: { en: 'Trace along the arrows, then write on the empty line.', fr: 'Repasse dans le sens des flèches, puis écris sur la ligne vide.', ar: 'نُمَرِّرُ الْقَلَمَ مَعَ الْأَسْهُمِ، ثُمَّ نَكْتُبُ عَلَى السَّطْرِ الْفَارِغ.' },
});

export const SHAPE_NAMES = defineStrings('trace.shapes', {
  circle: { en: 'Circle', fr: 'Le cercle', ar: 'دَائِرَة' },
  square: { en: 'Square', fr: 'Le carré', ar: 'مُرَبَّع' },
  triangle: { en: 'Triangle', fr: 'Le triangle', ar: 'مُثَلَّث' },
  rectangle: { en: 'Rectangle', fr: 'Le rectangle', ar: 'مُسْتَطِيل' },
  heart: { en: 'Heart', fr: 'Le cœur', ar: 'قَلْب' },
  star: { en: 'Star', fr: 'L’étoile', ar: 'نَجْمَة' },
  house: { en: 'House', fr: 'La maison', ar: 'بَيْت' },
  spiral: { en: 'Spiral', fr: 'La spirale', ar: 'شَكْلٌ حَلَزُونِيّ' },
});

export const DIGIT_NAMES = defineStrings('trace.digits', {
  n0: { en: 'zero', fr: 'zéro', ar: 'صِفْر' },
  n1: { en: 'one', fr: 'un', ar: 'وَاحِد' },
  n2: { en: 'two', fr: 'deux', ar: 'اِثْنَان' },
  n3: { en: 'three', fr: 'trois', ar: 'ثَلَاثَة' },
  n4: { en: 'four', fr: 'quatre', ar: 'أَرْبَعَة' },
  n5: { en: 'five', fr: 'cinq', ar: 'خَمْسَة' },
  n6: { en: 'six', fr: 'six', ar: 'سِتَّة' },
  n7: { en: 'seven', fr: 'sept', ar: 'سَبْعَة' },
  n8: { en: 'eight', fr: 'huit', ar: 'ثَمَانِيَة' },
  n9: { en: 'nine', fr: 'neuf', ar: 'تِسْعَة' },
});

export const ACCENT_NAMES = defineStrings('trace.accents', {
  eAcute: { en: 'E with an acute accent', fr: 'e accent aigu', ar: 'é' },
  eGrave: { en: 'E with a grave accent', fr: 'e accent grave', ar: 'è' },
  aGrave: { en: 'A with a grave accent', fr: 'a accent grave', ar: 'à' },
  cCedilla: { en: 'C with a cedilla', fr: 'c cédille', ar: 'ç' },
});

export const ARABIC_NAMES = defineStrings('trace.arabic', {
  alif: { en: 'alif', fr: 'alif', ar: 'أَلِف' },
  ba: { en: 'ba', fr: 'ba', ar: 'بَاء' },
  ta: { en: 'ta', fr: 'ta', ar: 'تَاء' },
  tha: { en: 'tha', fr: 'tha', ar: 'ثَاء' },
  jim: { en: 'jim', fr: 'jim', ar: 'جِيم' },
  hah: { en: 'hah', fr: 'hah', ar: 'حَاء' },
  kha: { en: 'kha', fr: 'kha', ar: 'خَاء' },
  dal: { en: 'dal', fr: 'dal', ar: 'دَال' },
  dhal: { en: 'dhal', fr: 'dhal', ar: 'ذَال' },
  ra: { en: 'ra', fr: 'ra', ar: 'رَاء' },
  zay: { en: 'zay', fr: 'zay', ar: 'زَاي' },
  sin: { en: 'sin', fr: 'sin', ar: 'سِين' },
  shin: { en: 'shin', fr: 'chin', ar: 'شِين' },
  sad: { en: 'sad', fr: 'sad', ar: 'صَاد' },
  dad: { en: 'dad', fr: 'dad', ar: 'ضَاد' },
  tah: { en: 'tah', fr: 'tah', ar: 'طَاء' },
  zah: { en: 'zah', fr: 'zah', ar: 'ظَاء' },
  ayn: { en: 'ayn', fr: 'ayn', ar: 'عَيْن' },
  ghayn: { en: 'ghayn', fr: 'ghayn', ar: 'غَيْن' },
  fa: { en: 'fa', fr: 'fa', ar: 'فَاء' },
  qaf: { en: 'qaf', fr: 'qaf', ar: 'قَاف' },
  kaf: { en: 'kaf', fr: 'kaf', ar: 'كَاف' },
  lam: { en: 'lam', fr: 'lam', ar: 'لَام' },
  mim: { en: 'mim', fr: 'mim', ar: 'مِيم' },
  nun: { en: 'nun', fr: 'noun', ar: 'نُون' },
  ha: { en: 'ha', fr: 'ha', ar: 'هَاء' },
  waw: { en: 'waw', fr: 'waw', ar: 'وَاو' },
  ya: { en: 'ya', fr: 'ya', ar: 'يَاء' },
});
