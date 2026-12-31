import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('compare', {
  /* Groups. */
  more: { en: 'more', fr: 'le plus', ar: 'أَكْثَر' },
  fewer: { en: 'fewer', fr: 'le moins', ar: 'أَقَلّ' },
  same: { en: 'Both the same', fr: 'Autant des deux côtés', ar: 'الْمَجْمُوعَتَانِ مُتَسَاوِيَتَان' },
  group: { en: '{name}: {n}', fr: '{name} : {n}', ar: '{name}: {n}' },
  ball: { en: 'Balls', fr: 'Balles', ar: 'كُرَات' },
  isMore: { en: '{a} is more than {b}.', fr: '{a}, c’est plus que {b}.', ar: '{a} أَكْثَرُ مِنْ {b}.' },
  isFewer: { en: '{a} is less than {b}.', fr: '{a}, c’est moins que {b}.', ar: '{a} أَقَلُّ مِنْ {b}.' },
  areSame: { en: '{a} and {b}: the same!', fr: '{a} et {b} : autant !', ar: '{a} وَ{b}: مُتَسَاوِيَان!' },
  partner: { en: 'Who has no partner?', fr: 'Qui n’a pas d’ami ?', ar: 'مَنْ يَبْقَى بِلَا رَفِيق؟' },
  tens: { en: 'Look at the tens first.', fr: 'Regarde d’abord les dizaines.', ar: 'نَنْظُرُ إِلَى الْعَشَرَاتِ أَوَّلًا.' },
  here: { en: 'It is here.', fr: 'C’est ici.', ar: 'هُنَا الْجَوَاب.' },

  /* The sign. */
  signs: { en: 'The three signs', fr: 'Les trois signes', ar: 'الْإِشَارَاتُ الثَّلَاث' },
  less: { en: 'is less than', fr: 'est plus petit que', ar: 'أَصْغَرُ مِنْ' },
  equal: { en: 'is equal to', fr: 'est égal à', ar: 'يُسَاوِي' },
  greater: { en: 'is greater than', fr: 'est plus grand que', ar: 'أَكْبَرُ مِنْ' },
  isLess: { en: '{a} is less than {b}.', fr: '{a} est plus petit que {b}.', ar: '{a} أَصْغَرُ مِنْ {b}.' },
  isEqual: { en: '{a} is equal to {b}.', fr: '{a} est égal à {b}.', ar: '{a} يُسَاوِي {b}.' },
  isGreater: { en: '{a} is greater than {b}.', fr: '{a} est plus grand que {b}.', ar: '{a} أَكْبَرُ مِنْ {b}.' },
  plus: { en: '{a} plus {b}', fr: '{a} plus {b}', ar: '{a} زَائِد {b}' },
  minus: { en: '{a} minus {b}', fr: '{a} moins {b}', ar: '{a} نَاقِص {b}' },
  times: { en: '{a} times {b}', fr: '{a} fois {b}', ar: '{a} ضَرْب {b}' },
  line: { en: 'Further along the line is bigger.', fr: 'Plus loin sur la ligne, c’est plus grand.', ar: 'الْأَبْعَدُ عَلَى الْخَطِّ هُوَ الْأَكْبَر.' },

  /* Even and odd. */
  even: { en: 'even', fr: 'pair', ar: 'زَوْجِيّ' },
  odd: { en: 'odd', fr: 'impair', ar: 'فَرْدِيّ' },
  evenDoor: { en: 'The door for even numbers', fr: 'La porte des nombres pairs', ar: 'بَابُ الْأَعْدَادِ الزَّوْجِيَّة' },
  oddDoor: { en: 'The door for odd numbers', fr: 'La porte des nombres impairs', ar: 'بَابُ الْأَعْدَادِ الْفَرْدِيَّة' },
  isEven: { en: '{a} is even.', fr: '{a} est pair.', ar: '{a} عَدَدٌ زَوْجِيّ.' },
  isOdd: { en: '{a} is odd.', fr: '{a} est impair.', ar: '{a} عَدَدٌ فَرْدِيّ.' },
  together: { en: 'Everybody has a partner.', fr: 'Chacun a son ami.', ar: 'لِكُلِّ وَاحِدٍ رَفِيق.' },
  alone: { en: 'One is left alone.', fr: 'Il en reste un tout seul.', ar: 'بَقِيَ وَاحِدٌ وَحْدَهُ.' },
  lastDigit: { en: 'Only the last digit counts: {n}', fr: 'Seul le dernier chiffre compte : {n}', ar: 'الرَّقْمُ الْأَخِيرُ وَحْدَهُ يُقَرِّر: {n}' },
});

/** What to do with a pencil. */
export const PAPER = defineStrings('compare.paper', {
  more: { en: 'Tick the group with more.', fr: 'Coche le groupe où il y en a le plus.', ar: 'نَضَعُ عَلَامَةً تَحْتَ الْمَجْمُوعَةِ الْأَكْثَرِ عَدَدًا.' },
  fewer: { en: 'Tick the group with fewer.', fr: 'Coche le groupe où il y en a le moins.', ar: 'نَضَعُ عَلَامَةً تَحْتَ الْمَجْمُوعَةِ الْأَقَلِّ عَدَدًا.' },
  both: { en: 'More or fewer? Read the word, and tick the right group.', fr: 'Le plus ou le moins ? Lis le mot et coche le bon groupe.', ar: 'الْأَكْثَرُ أَمِ الْأَقَلّ؟ نَقْرَأُ الْكَلِمَةَ وَنَضَعُ عَلَامَةً تَحْتَ الْمَجْمُوعَةِ الصَّحِيحَة.' },
  same: { en: 'Are there as many? Then tick the =.', fr: 'Il y en a autant ? Alors coche le =.', ar: 'إِذَا تَسَاوَتَا نَضَعُ الْعَلَامَةَ تَحْتَ =.' },
  sign: { en: 'Write the right sign: <, = or >.', fr: 'Écris le bon signe : <, = ou >.', ar: 'نَكْتُبُ الْإِشَارَةَ الصَّحِيحَة: \u2066<\u2069 أَوْ = أَوْ \u2066>\u2069.' },
  crowd: { en: 'Circle two and two. Is one left alone? Then tick the door with the lonely dot.', fr: 'Entoure-les deux par deux. S’il en reste un, coche la porte avec le point tout seul.', ar: 'نُحِيطُ كُلَّ اثْنَيْنِ بِدَائِرَة. إِذَا بَقِيَ وَاحِدٌ نَخْتَارُ الْبَابَ ذَا النُّقْطَةِ الْوَحِيدَة.' },
  number: { en: 'Circle all even numbers.', fr: 'Entoure tous les nombres pairs.', ar: 'نُحِيطُ كُلَّ عَدَدٍ زَوْجِيٍّ بِدَائِرَة.' },
});
