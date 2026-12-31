import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('share', {
  /* Said while children play. */
  wishMore: { en: 'It’s a birthday! The birthday child gets {n} more than the others.', fr: 'C’est un anniversaire ! L’enfant fêté en reçoit {n} de plus que les autres.', ar: 'إِنَّهُ عِيدُ مِيلَاد! صَاحِبُ الْعِيدِ يَأْخُذُ أَكْثَرَ مِنَ الْبَاقِينَ {by}.' },
  wishTwice: { en: 'Somebody has a wish: twice as many as the others!', fr: 'Quelqu’un a un souhait : en recevoir deux fois plus que les autres !', ar: 'أَحَدُ الْأَصْدِقَاءِ يَطْلُبُ ضِعْفَ مَا يَأْخُذُهُ الْبَاقُون!' },
  wishFewer: { en: 'Somebody does not want so many: {n} fewer than the others.', fr: 'Quelqu’un n’en veut pas autant : {n} de moins que les autres.', ar: 'أَحَدُ الْأَصْدِقَاءِ يَطْلُبُ أَقَلَّ مِنَ الْبَاقِينَ {by}.' },
  unfair: { en: 'Look, not everybody has a fair share yet.', fr: 'Regarde, le partage n’est pas encore juste.', ar: 'لِنَنْظُرْ: الْقِسْمَةُ لَيْسَتْ عَادِلَةً بَعْد.' },
  enough: { en: 'There is still enough for everybody!', fr: 'Il y en a encore assez pour tout le monde !', ar: 'مَا زَالَ هُنَاكَ مَا يَكْفِي الْجَمِيع!' },
  notEnough: { en: 'That is not enough for everybody.', fr: 'Il n’y en a pas assez pour tout le monde.', ar: 'هٰذَا لَا يَكْفِي الْجَمِيع.' },
  intoJar: { en: 'That is not enough for everybody. It goes into the jar!', fr: 'Il n’y en a pas assez pour tout le monde. Hop, dans le bocal !', ar: 'هٰذَا لَا يَكْفِي الْجَمِيع. نَضَعُهُ فِي الْمَرْطَبَان!' },
  howManyLeft: { en: 'And how many are left over?', fr: 'Et combien en reste-t-il ?', ar: 'وَكَمْ يَبْقَى؟' },
  fair: { en: 'That is fair!', fr: 'C’est un partage juste !', ar: 'قِسْمَةٌ عَادِلَة!' },
  same: { en: 'Everybody gets {n}!', fr: 'Chacun en reçoit {n} !', ar: 'لِكُلِّ وَاحِدٍ {n}!' },
  sameAndRest: { en: 'Everybody gets {n}, with {rest} left over.', fr: 'Chacun en reçoit {n}, et il en reste {rest}.', ar: 'لِكُلِّ وَاحِدٍ {n}، وَيَبْقَى {rest}.' },

  /* On the stage. */
  unknown: { en: '?', fr: '?', ar: '؟' },
  /** The sign for dividing, as schools write it. */
  divided: { en: '÷', fr: ':', ar: '÷' },

  /* Only heard, by children who use a screen reader. */
  plate: { en: '{friend}: {n}. Give one more', fr: '{friend} : {n}. En donner un de plus', ar: '{friend}: {n}. نُعْطِي وَاحِدًا' },
  plateOf: { en: 'The plate of the {friend}', fr: 'L’assiette : {friend}', ar: 'صَحْنُ الصَّدِيق: {friend}' },
  back: { en: 'Take one back: {friend}', fr: 'En reprendre un : {friend}', ar: 'نَسْتَعِيدُ وَاحِدًا: {friend}' },
  backFromJar: { en: 'Take one out of the jar', fr: 'En sortir un du bocal', ar: 'نَأْخُذُ وَاحِدًا مِنَ الْمَرْطَبَان' },
  platter: { en: 'On the platter: {n}', fr: 'Sur le plateau : {n}', ar: 'عَلَى الطَّبَق: {n}' },
  jar: { en: 'The jar: {n}. Put one in', fr: 'Le bocal : {n}. En mettre un dedans', ar: 'اَلْمَرْطَبَان: {n}. نَضَعُ وَاحِدًا فِيه' },
  jarName: { en: 'The jar', fr: 'Le bocal', ar: 'اَلْمَرْطَبَان' },
  oneEach: { en: 'One for each', fr: 'Un pour chacun', ar: 'وَاحِدٌ لِكُلِّ صَدِيق' },
  thing: { en: 'Thing', fr: 'Objet', ar: 'شَيْء' },
  numbers: { en: 'Numbers', fr: 'Nombres', ar: 'اَلْأَعْدَاد' },
  wishAgain: { en: 'Hear the wish again', fr: 'Réécouter le souhait', ar: 'نَسْمَعُ الطَّلَبَ مِنْ جَدِيد' },
  table: { en: 'Things: {count}. Friends: {friends}.', fr: 'Objets : {count}. Amis : {friends}.', ar: 'اَلْأَشْيَاء: {count}. اَلْأَصْدِقَاء: {friends}.' },
});

/** "By two" is one word in Arabic, and a digit after it would be read out wrongly. */
export const BY: Record<number, string> = { 1: 'بِوَاحِد', 2: 'بِاثْنَيْن', 3: 'بِثَلَاثَة' };

export const NAMES = defineStrings('share.friend', {
  bear: { en: 'bear', fr: 'l’ours', ar: 'الدُّبّ' },
  rabbit: { en: 'rabbit', fr: 'le lapin', ar: 'الْأَرْنَب' },
  frog: { en: 'frog', fr: 'la grenouille', ar: 'الضِّفْدَع' },
  chick: { en: 'chick', fr: 'le poussin', ar: 'الصُّوص' },
  elephant: { en: 'elephant', fr: 'l’éléphant', ar: 'الْفِيل' },
  mouse: { en: 'mouse', fr: 'la souris', ar: 'الْفَأْر' },
  cat: { en: 'cat', fr: 'le chat', ar: 'الْقِطَّة' },
  panda: { en: 'panda', fr: 'le panda', ar: 'الْبَانْدَا' },
});

/** What to do with a pencil. */
export const PAPER = defineStrings('share.paper', {
  sum: { en: 'Draw the same number of things on every plate. Then write the sum.', fr: 'Dessine le même nombre d’objets dans chaque assiette. Puis écris le calcul.', ar: 'نَرْسُمُ الْعَدَدَ نَفْسَهُ فِي كُلِّ صَحْن، ثُمَّ نَكْتُبُ الْعَمَلِيَّة.' },
  wishes: { en: 'Share fairly and look at the wishes. Write under every plate how many there are.', fr: 'Partage bien et regarde les souhaits. Écris sous chaque assiette combien il y en a.', ar: 'نُوَزِّعُ بِعَدْلٍ وَنَنْظُرُ إِلَى الطَّلَبَات، ثُمَّ نَكْتُبُ الْعَدَدَ تَحْتَ كُلِّ صَحْن.' },
  left: { en: 'Left over:', fr: 'Il reste :', ar: 'اَلْبَاقِي:' },
});
