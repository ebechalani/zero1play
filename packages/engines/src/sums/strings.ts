import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('sums', {
  /* Read aloud, and by screen readers. */
  plus: { en: '{a} plus {b}', fr: '{a} plus {b}', ar: '{a} زَائِد {b}' },
  minus: { en: '{a} minus {b}', fr: '{a} moins {b}', ar: '{a} نَاقِص {b}' },
  times: { en: '{a} times {b}', fr: '{a} fois {b}', ar: '{a} ضَرْب {b}' },
  divided: { en: '{a} divided by {b}', fr: '{a} divisé par {b}', ar: '{a} عَلَى {b}' },
  equals: { en: '{sum} equals {n}', fr: '{sum} égale {n}', ar: '{sum} يُسَاوِي {n}' },
  hear: { en: 'Hear the sum', fr: 'Écouter le calcul', ar: 'نَسْمَعُ الْمَسْأَلَة' },
  unknown: { en: '?', fr: '?', ar: '؟' },
  height: { en: 'The rocket: {n} of {all}', fr: 'La fusée : {n} sur {all}', ar: 'الصَّارُوخ: {n} مِنْ {all}' },
  landed: { en: 'The rocket has landed.', fr: 'La fusée est arrivée.', ar: 'وَصَلَ الصَّارُوخ.' },
  thisTime: { en: 'This flight', fr: 'Ce vol', ar: 'هٰذِهِ الرِّحْلَة' },
  bestTime: { en: 'Best one before', fr: 'Meilleur vol d’avant', ar: 'أَفْضَلُ رِحْلَةٍ سَابِقَة' },
  seconds: { en: '{n} s', fr: '{n} s', ar: '{n} ث' },

  frame: { en: 'Ten places, {n} are full', fr: 'Dix places, dont {n} pleines', ar: 'عَشَرَةُ أَمَاكِن، الْمُمْتَلِئَةُ {n}' },
  chosen: { en: '{n}, chosen', fr: '{n}, choisi', ar: '{n}، مُخْتَار' },
  row: { en: 'Which two make ten?', fr: 'Lesquels font dix ensemble ?', ar: 'أَيُّ عَدَدَيْنِ مَجْمُوعُهُمَا عَشَرَة؟' },
  isTen: { en: '{a} and {b} make ten!', fr: '{a} et {b} font dix !', ar: '{a} وَ{b} مَجْمُوعُهُمَا عَشَرَة!' },
  fill: { en: 'How many are missing to make {n}?', fr: 'Combien en manque-t-il pour faire {n} ?', ar: 'كَمْ يَنْقُصُ لِنَصِلَ إِلَى {n}؟' },
  rest: { en: 'How many are left?', fr: 'Combien en reste-t-il ?', ar: 'كَمْ يَبْقَى؟' },
  total: { en: 'How many altogether?', fr: 'Combien en tout ?', ar: 'كَمِ الْمَجْمُوع؟' },

  hat: { en: 'The magic hat', fr: 'Le chapeau magique', ar: 'الْقُبَّعَةُ السِّحْرِيَّة' },
  again: { en: 'Watch again', fr: 'Revoir', ar: 'نُشَاهِدُ مِنْ جَدِيد' },
  goIn: { en: 'In: {n}', fr: 'Entrées : {n}', ar: 'دَخَلَ: {n}' },
  goOut: { en: 'Out: {n}', fr: 'Sorties : {n}', ar: 'خَرَجَ: {n}' },
  inside: { en: 'How many are in the hat now?', fr: 'Combien y en a-t-il dans le chapeau, maintenant ?', ar: 'كَمْ يُوجَدُ فِي الْقُبَّعَةِ الْآن؟' },
  yellowStar: { en: 'Yellow star', fr: 'Étoile jaune', ar: 'نَجْمَةٌ صَفْرَاء' },
  blueStar: { en: 'Blue star', fr: 'Étoile bleue', ar: 'نَجْمَةٌ زَرْقَاء' },
  numbers: { en: 'Numbers', fr: 'Nombres', ar: 'الْأَعْدَاد' },
});

/** What to do with a pencil. */
export const PAPER = defineStrings('sums.paper', {
  rocket: { en: 'Solve the sums. Colour one ring for every row, up to the rocket!', fr: 'Calcule. Pour chaque ligne finie, colorie un anneau jusqu’à la fusée !', ar: 'نَحُلُّ الْمَسَائِل. نُلَوِّنُ حَلْقَةً عَنْ كُلِّ سَطْرٍ حَتَّى نَصِلَ إِلَى الصَّارُوخ!' },
  friends: { en: 'How many are missing to make ten? Draw them and write the number.', fr: 'Combien en manque-t-il pour faire dix ? Dessine-les et écris le nombre.', ar: 'كَمْ يَنْقُصُ لِنَصِلَ إِلَى عَشَرَة؟ نَرْسُمُهَا وَنَكْتُبُ الْعَدَد.' },
  pairs: { en: 'Circle two numbers that make ten. Then calculate.', fr: 'Entoure deux nombres qui font dix, puis calcule.', ar: 'نُحَوِّطُ عَدَدَيْنِ مَجْمُوعُهُمَا عَشَرَة، ثُمَّ نَحْسُب.' },
  split: { en: 'Stop at the full ten on the way.', fr: 'Passe par la dizaine.', ar: 'نَتَوَقَّفُ عِنْدَ الْعَشَرَةِ الْكَامِلَةِ فِي الطَّرِيق.' },
  hat: { en: 'What goes in, what comes out? Write how many are in the hat.', fr: 'Ce qui entre, ce qui sort… Écris combien il en reste dans le chapeau.', ar: 'مَا الَّذِي يَدْخُلُ وَمَا الَّذِي يَخْرُج؟ نَكْتُبُ كَمْ يَبْقَى فِي الْقُبَّعَة.' },
});
