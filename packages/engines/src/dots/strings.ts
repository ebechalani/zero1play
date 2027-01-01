import type { Lang } from '@zero1/core';
import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('dots', {
  // For screen readers, and some of it for the voice.
  board: { en: '{count} dots to join', fr: '{count} points à relier', ar: 'نِقَاطٌ لِلْوَصْلِ عَدَدُهَا {count}' },
  dot: { en: 'dot', fr: 'point', ar: 'نُقْطَة' },
  glowing: { en: '{dot}, glowing', fr: '{dot}, brille', ar: '{dot}، مُضِيئَة' },
  joined: { en: '{dot}, joined', fr: '{dot}, relié', ar: '{dot}، تَمَّ وَصْلُهَا' },
  later: { en: '{dot} comes later.', fr: '{dot}, c’est pour plus tard.', ar: '{dot} يَأْتِي لَاحِقًا.' },
  appeared: { en: 'A picture appears: {name}', fr: 'Une image apparaît : {name}', ar: 'ظَهَرَتْ صُورَة: {name}' },
  steps: { en: 'Always {step} more', fr: 'Toujours {step} de plus', ar: 'نَزِيدُ {step} كُلَّ مَرَّة' },
  backwards: { en: 'Always one less', fr: 'Toujours un de moins', ar: 'نُنْقِصُ وَاحِدًا كُلَّ مَرَّة' },
  // What the voice says when somebody asks for help, or does not find the next dot.
  glow: { en: 'Touch the dot that glows!', fr: 'Touche le point qui brille !', ar: 'لِنَلْمِسِ النُّقْطَةَ الْمُضِيئَة!' },
  nextNumber: { en: 'Which number comes after {dot}?', fr: 'Quel nombre vient après {dot} ?', ar: 'أَيُّ عَدَدٍ يَأْتِي بَعْدَ {dot}؟' },
  nextLetter: { en: 'Which letter comes after {dot}?', fr: 'Quelle lettre vient après {dot} ?', ar: 'أَيُّ حَرْفٍ يَأْتِي بَعْدَ {dot}؟' },
  more: { en: 'How much is {dot} plus {step}?', fr: 'Combien font {dot} plus {step} ?', ar: 'كَمْ يُسَاوِي {dot} زَائِد {step}؟' },
  oneLess: { en: 'Which number is one less than {dot}?', fr: 'Quel nombre vient juste avant {dot} ?', ar: 'أَيُّ عَدَدٍ يَأْتِي قَبْلَ {dot}؟' },
  here: { en: 'Now comes {dot}. Look for the glow!', fr: 'Maintenant, c’est {dot}. Cherche la lumière !', ar: 'اَلْآنَ يَأْتِي {dot}. لِنَبْحَثْ عَنِ الضَّوْء!' },
  // On paper.
  follow: { en: 'Follow the line from dot to dot. Then colour the picture.', fr: 'Suis la ligne de point en point, puis colorie l’image.', ar: 'نَتْبَعُ الْخَطَّ مِنْ نُقْطَةٍ إِلَى نُقْطَة، ثُمَّ نُلَوِّنُ الصُّورَة.' },
  numbers: { en: 'Join the numbers in order. Then colour the picture.', fr: 'Relie les nombres dans l’ordre, puis colorie l’image.', ar: 'نَصِلُ الْأَعْدَادَ بِالتَّرْتِيب، ثُمَّ نُلَوِّنُ الصُّورَة.' },
  letters: { en: 'Join the letters in order. Then colour the picture.', fr: 'Relie les lettres dans l’ordre, puis colorie l’image.', ar: 'نَصِلُ الْحُرُوفَ بِالتَّرْتِيب، ثُمَّ نُلَوِّنُ الصُّورَة.' },
  jumps: { en: 'Count in steps and join the dots. Then colour the picture.', fr: 'Compte par bonds et relie les points, puis colorie l’image.', ar: 'نَعُدُّ بِالْقَفْزِ وَنَصِلُ النِّقَاط، ثُمَّ نُلَوِّنُ الصُّورَة.' },
  what: { en: 'It is:', fr: 'C’est :', ar: 'هٰذِهِ صُورَةُ:' },
});

/** What a voice calls the Arabic letters. The Latin ones it knows by itself. */
const ARABIC_NAMES = [
  'أَلِف', 'بَاء', 'تَاء', 'ثَاء', 'جِيم', 'حَاء', 'خَاء', 'دَال', 'ذَال', 'رَاء', 'زَاي', 'سِين', 'شِين', 'صَاد',
  'ضَاد', 'طَاء', 'ظَاء', 'عَيْن', 'غَيْن', 'فَاء', 'قَاف', 'كَاف', 'لَام', 'مِيم', 'نُون', 'هَاء', 'وَاو', 'يَاء',
];
export function letterName(letter: string, alphabet: string, lang: Lang): string {
  const place = alphabet.indexOf(letter);
  return lang === 'ar' && place >= 0 ? ARABIC_NAMES[place] : letter.toUpperCase();
}

