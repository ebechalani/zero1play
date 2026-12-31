import { definePlural, defineStrings } from '@zero1/i18n';
import type { Rule, Sign } from './stones.ts';

export const S = defineStrings('number-hunt', {
  garden: { en: 'The garden', fr: 'Le jardin', ar: 'الْحَدِيقَة' },
  collect: { en: 'Water this stone', fr: 'Arroser cette pierre', ar: 'لِنَسْقِ هٰذَا الْحَجَر' },
  hear: { en: 'Hear it again', fr: 'Réécouter', ar: 'لِنَسْمَعْ مَرَّةً أُخْرَى' },
  isFlower: { en: '{stone}: a flower', fr: '{stone} : une fleur', ar: '{stone}: زَهْرَة' },
  isTried: { en: '{stone}: does not fit', fr: '{stone} : ne convient pas', ar: '{stone}: لَا يُنَاسِب' },
  hasSnail: { en: '{stone}: the snail is asleep here', fr: '{stone} : l’escargot y dort', ar: '{stone}: الْحَلَزُونُ نَائِمٌ هُنَا' },
  makes: { en: '{sum} makes {n}', fr: '{sum} égale {n}', ar: '{sum} يُسَاوِي {n}' },
  between: { en: '{value} lies between {low} and {high}', fr: '{value} est entre {low} et {high}', ar: '{value} بَيْنَ {low} وَ {high}' },
  left: { en: '{sum}: {rest} left over', fr: '{sum} : il reste {rest}', ar: '{sum}: يَبْقَى {rest}' },
  bigger: { en: '{value} is bigger than {n}', fr: '{value} est plus grand que {n}', ar: '{value} أَكْبَرُ مِنْ {n}' },
  one: { en: '{one} has only one factor, a prime number has two', fr: '{one} n’a qu’un diviseur, un nombre premier en a deux', ar: 'لِلْعَدَدِ {one} قَاسِمٌ وَاحِد، وَلِلْعَدَدِ الْأَوَّلِيِّ قَاسِمَان' },
  done: { en: 'The garden is in bloom!', fr: 'Le jardin est en fleurs !', ar: 'أَزْهَرَتِ الْحَدِيقَة!' },
  paper: { en: 'Colour all the stones that fit the sign.', fr: 'Colorie toutes les pierres qui vont avec le panneau.', ar: 'نُلَوِّنُ كُلَّ الْحِجَارَةِ الَّتِي تُنَاسِبُ اللَّوْحَة.' },
});

/** Beside the number on the sign. */
export const SIGN_WORDS = defineStrings('number-hunt.sign', {
  equal: { en: 'makes {n}', fr: 'ça fait {n}', ar: 'يُسَاوِي {n}' },
  'not-equal': { en: 'does not make {n}', fr: 'ça ne fait pas {n}', ar: 'لَا يُسَاوِي {n}' },
  multiples: { en: 'multiples of {n}', fr: 'multiples de {n}', ar: 'مُضَاعَفَاتُ {n}' },
  factors: { en: 'factors of {n}', fr: 'diviseurs de {n}', ar: 'قَوَاسِمُ {n}' },
  primes: { en: 'prime numbers', fr: 'nombres premiers', ar: 'أَعْدَادٌ أَوَّلِيَّة' },
}) satisfies Record<Rule, unknown>;

/** Said at the beginning of every garden. */
export const QUESTS = defineStrings('number-hunt.quest', {
  equal: { en: 'Let’s find everything that makes {n}!', fr: 'Trouvons tout ce qui fait {n} !', ar: 'لِنَبْحَثْ عَنْ كُلِّ مَا يُسَاوِي {n}!' },
  'not-equal': { en: 'Let’s find everything that does not make {n}!', fr: 'Trouvons tout ce qui ne fait pas {n} !', ar: 'لِنَبْحَثْ عَنْ كُلِّ مَا لَا يُسَاوِي {n}!' },
  multiples: { en: 'Let’s find the multiples of {n}!', fr: 'Trouvons les multiples de {n} !', ar: 'لِنَبْحَثْ عَنْ مُضَاعَفَاتِ {n}!' },
  factors: { en: 'Which numbers divide {n} with nothing left over?', fr: 'Quels nombres divisent {n} sans reste ?', ar: 'مَا الْأَعْدَادُ الَّتِي تَقْسِمُ {n} مِنْ دُونِ بَاقٍ؟' },
  primes: { en: 'Which numbers can only be divided by {one} and by themselves?', fr: 'Quels nombres ne se divisent que par {one} et par eux-mêmes ?', ar: 'مَا الْأَعْدَادُ الَّتِي لَا تَقْبَلُ الْقِسْمَةَ إِلَّا عَلَى {one} وَعَلَى نَفْسِهَا؟' },
}) satisfies Record<Rule, unknown>;

/** A rule of thumb. `{list}` is a row of examples that goes on. */
export const TIPS = defineStrings('number-hunt.tip', {
  equal: { en: 'It goes on like this: {list} …', fr: 'On continue ainsi : {list} …', ar: 'نُتَابِعُ هٰكَذَا: {list} …' },
  'not-equal': { en: 'These make {n}, so they stay: {list} …', fr: 'Ceux-ci font {n}, on les laisse : {list} …', ar: 'هٰذِهِ تُسَاوِي {n}، فَنَتْرُكُهَا: {list} …' },
  multiples: { en: 'Always add {n}: {list} …', fr: 'On ajoute toujours {n} : {list} …', ar: 'نُضِيفُ {n} كُلَّ مَرَّة: {list} …' },
  even: { en: 'They end in {digits}', fr: 'Ils se terminent par {digits}', ar: 'تَنْتَهِي بِأَحَدِ هٰذِهِ الْأَرْقَام: {digits}' },
  five: { en: 'They end in {zero} or {five}', fr: 'Ils se terminent par {zero} ou {five}', ar: 'تَنْتَهِي بِالرَّقْمِ {zero} أَوْ {five}' },
  ten: { en: 'They end in {zero}', fr: 'Ils se terminent par {zero}', ar: 'تَنْتَهِي بِالرَّقْمِ {zero}' },
  digits: { en: 'Add up the digits: that makes a multiple of {n}, too', fr: 'Additionne les chiffres : ça fait aussi un multiple de {n}', ar: 'نَجْمَعُ أَرْقَامَ الْعَدَد، فَنَحْصُلُ أَيْضًا عَلَى أَحَدِ مُضَاعَفَاتِ {n}' },
  factors: { en: 'They come in pairs: {list} = {n}', fr: 'Ils vont par deux : {list} = {n}', ar: 'تَأْتِي اثْنَيْنِ اثْنَيْن: {list} = {n}' },
  primes: { en: 'A number from a times table is not prime', fr: 'Un nombre qui est dans une table n’est pas premier', ar: 'الْعَدَدُ الْمَوْجُودُ فِي جَدْوَلِ الضَّرْبِ لَيْسَ أَوَّلِيًّا' },
});

export const LEFT = definePlural('number-hunt.left', {
  en: { one: '{count} more to find!', other: '{count} more to find!' },
  fr: { one: 'Encore {count} à trouver !', other: 'Encore {count} à trouver !' },
  ar: { one: 'بَقِيَ حَجَرٌ وَاحِد!', two: 'بَقِيَ حَجَرَان!', few: 'بَقِيَتْ {count} حِجَارَة!', other: 'بَقِيَ {count} حَجَرًا!' },
});

/** For the voice and for screen readers. */
export const SPOKEN_SIGNS = defineStrings('number-hunt.spoken', {
  plus: { en: 'plus', fr: 'plus', ar: 'زَائِد' },
  minus: { en: 'minus', fr: 'moins', ar: 'نَاقِص' },
  times: { en: 'times', fr: 'fois', ar: 'ضَرْب' },
  divided: { en: 'divided by', fr: 'divisé par', ar: 'تَقْسِيم' },
  equals: { en: 'equals', fr: 'égale', ar: 'يُسَاوِي' },
}) satisfies Record<Sign | 'equals', unknown>;
