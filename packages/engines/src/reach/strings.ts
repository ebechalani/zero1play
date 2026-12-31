import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('reach', {
  /* The stones. */
  friend: { en: 'The stone friend waits for {n}', fr: 'L’ami de pierre attend {n}', ar: 'الصَّدِيقُ الْحَجَرِيُّ يَنْتَظِرُ {n}' },
  happy: { en: 'The stone friend has {n}!', fr: 'L’ami de pierre a {n} !', ar: 'حَصَلَ الصَّدِيقُ الْحَجَرِيُّ عَلَى {n}!' },
  stone: { en: 'Stone {n}', fr: 'Pierre {n}', ar: 'الْحَجَرُ {n}' },
  stones: { en: 'The stones', fr: 'Les pierres', ar: 'الْأَحْجَار' },
  machine: { en: 'The melting machine', fr: 'La machine à fondre', ar: 'آلَةُ الصَّهْر' },
  bowl: { en: 'Bowl {n}', fr: 'Bol {n}', ar: 'الْوِعَاءُ {n}' },
  dent: { en: 'Place {n}', fr: 'Place {n}', ar: 'الْمَكَانُ {n}' },
  help: { en: 'Press Enter to put the stone into the machine, or to take it out again.', fr: 'Appuie sur Entrée pour mettre la pierre dans la machine ou l’en sortir.', ar: 'بِالضَّغْطِ عَلَى إِدْخَال نَضَعُ الْحَجَرَ فِي الْآلَةِ أَوْ نُخْرِجُهُ مِنْهَا.' },
  isIn: { en: '{n} is in the machine.', fr: '{n} est dans la machine.', ar: '{n} فِي الْآلَة.' },
  isOut: { en: '{n} is back.', fr: '{n} est de retour.', ar: 'عَادَ {n}.' },
  signs: { en: 'Signs', fr: 'Signes', ar: 'الْإِشَارَات' },
  plus: { en: 'plus', fr: 'plus', ar: 'زَائِد' },
  minus: { en: 'minus', fr: 'moins', ar: 'نَاقِص' },
  times: { en: 'times', fr: 'fois', ar: 'ضَرْب' },
  divided: { en: 'divided by', fr: 'divisé par', ar: 'عَلَى' },
  equals: { en: '{a} {sign} {b} equals {n}', fr: '{a} {sign} {b} égale {n}', ar: '{a} {sign} {b} يُسَاوِي {n}' },
  way: { en: 'The way so far', fr: 'Le chemin parcouru', ar: 'الطَّرِيقُ حَتَّى الْآن' },

  /* Why something does not melt. */
  turned: { en: '{a} is less than {b}. It works the other way round!', fr: '{a} est plus petit que {b}. Dans l’autre sens, ça marche !', ar: '{a} أَصْغَرُ مِنْ {b}. بِالْعَكْسِ يَنْجَحُ الْأَمْر!' },
  leftOver: { en: '{a} divided by {b} leaves something over.', fr: '{a} divisé par {b} : il y a un reste.', ar: '{a} عَلَى {b}: يَبْقَى شَيْء.' },
  byZero: { en: 'Nobody can divide by zero.', fr: 'On ne peut pas diviser par zéro.', ar: 'لَا تُمْكِنُ الْقِسْمَةُ عَلَى صِفْر.' },
  tooBig: { en: 'Too heavy! A stone carries {n} at most.', fr: 'Trop lourd ! Une pierre porte {n} au maximum.', ar: 'ثَقِيلٌ جِدًّا! يَحْمِلُ الْحَجَرُ {n} عَلَى الْأَكْثَر.' },
  stuck: { en: 'That makes {n}. Let’s go one step back!', fr: 'Ça fait {n}. On revient d’un pas !', ar: 'النَّاتِجُ {n}. لِنَرْجِعْ خُطْوَة!' },
  notAll: { en: '{n}! But every stone has to help.', fr: '{n} ! Mais chaque pierre doit servir.', ar: '{n}! لٰكِنَّنَا نَحْتَاجُ إِلَى كُلِّ الْأَحْجَار.' },

  /* Buttons. */
  back: { en: 'One step back', fr: 'Un pas en arrière', ar: 'خُطْوَةٌ إِلَى الْوَرَاء' },
  again: { en: 'From the beginning', fr: 'Depuis le début', ar: 'مِنَ الْبِدَايَة' },

  /* The target. */
  target: { en: 'The target', fr: 'La cible', ar: 'لَوْحَةُ التَّصْوِيب' },
  ring: { en: 'Ring worth {n}', fr: 'Anneau de {n}', ar: 'حَلْقَةٌ قِيمَتُهَا {n}' },
  hit: { en: '{n}! Arrows left: {left}', fr: '{n} ! Flèches restantes : {left}', ar: '{n}! السِّهَامُ الْبَاقِيَة: {left}' },
  takeBack: { en: 'Take back the arrow worth {n}', fr: 'Reprendre la flèche de {n}', ar: 'نَسْتَعِيدُ السَّهْمَ ذَا الْقِيمَةِ {n}' },
  sum: { en: 'The points', fr: 'Les points', ar: 'النِّقَاط' },
  howMuch: { en: 'How many points altogether?', fr: 'Combien de points en tout ?', ar: 'كَمْ مَجْمُوعُ النِّقَاط؟' },
  tooFew: { en: 'That makes {n}: {m} too few.', fr: 'Ça fait {n} : il manque {m}.', ar: 'الْمَجْمُوعُ {n}: يَنْقُصُ {m}.' },
  tooMany: { en: 'That makes {n}: {m} too many.', fr: 'Ça fait {n} : {m} de trop.', ar: 'الْمَجْمُوعُ {n}: يَزِيدُ {m}.' },
  sameWay: { en: 'We have this way already. Let’s find another one!', fr: 'On a déjà cette façon. On en cherche une autre !', ar: 'وَجَدْنَا هٰذِهِ الطَّرِيقَةَ مِنْ قَبْل. لِنَبْحَثْ عَنْ أُخْرَى!' },
  another: { en: 'Right! And now another way.', fr: 'Bravo ! Et maintenant, une autre façon.', ar: 'صَحِيح! وَالْآنَ طَرِيقَةٌ أُخْرَى.' },
  throwAll: { en: 'Throw all your arrows. They hit where you tap!', fr: 'Lance toutes tes flèches. Elles arrivent là où tu touches !', ar: 'نَرْمِي كُلَّ السِّهَام. إِنَّهَا تُصِيبُ الْمَكَانَ الَّذِي نَلْمِسُهُ!' },
  missing: { en: 'Still missing: {n}', fr: 'Il manque encore : {n}', ar: 'مَا زَالَ يَنْقُصُ: {n}' },
  unknown: { en: '?', fr: '?', ar: '؟' },
});

/** What to do with a pencil. */
export const PAPER = defineStrings('reach.paper', {
  goal: { en: 'Calculate with the stones until you reach the number. Some may be left over.', fr: 'Calcule avec les pierres pour atteindre le nombre. Il peut en rester.', ar: 'نَحْسُبُ بِالْأَحْجَارِ حَتَّى نَصِلَ إِلَى الْعَدَد. قَدْ يَبْقَى بَعْضُهَا.' },
  all: { en: 'Use all four numbers, each one once, and make 24.', fr: 'Utilise les quatre nombres, chacun une fois, pour faire 24.', ar: 'نَسْتَعْمِلُ الْأَعْدَادَ الْأَرْبَعَة، كُلَّ عَدَدٍ مَرَّةً وَاحِدَة، لِنَصِلَ إِلَى 24.' },
  add: { en: 'How many points did the arrows get?', fr: 'Combien de points ont marqué les flèches ?', ar: 'كَمْ نُقْطَةً جَمَعَتِ السِّهَام؟' },
  reach: { en: 'Which rings do the arrows have to hit? Reach the number exactly.', fr: 'Quels anneaux faut-il toucher ? Atteins exactement le nombre.', ar: 'أَيُّ حَلَقَاتٍ تُصِيبُهَا السِّهَامُ لِنَصِلَ إِلَى الْعَدَدِ تَمَامًا؟' },
  two: { en: 'Which rings do the arrows have to hit? Find two different ways.', fr: 'Quels anneaux faut-il toucher ? Trouve deux façons différentes.', ar: 'أَيُّ حَلَقَاتٍ تُصِيبُهَا السِّهَام؟ نَجِدُ طَرِيقَتَيْنِ مُخْتَلِفَتَيْن.' },
});
