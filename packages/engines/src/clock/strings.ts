import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('clock', {
  /** The time stands in words, such as "a quarter past three" or "السَّاعَةُ الثَّالِثَةُ وَالرُّبْع". */
  itIs: { en: 'It is {time}.', fr: 'Il est {time}.', ar: 'إِنَّهَا {time}.' },
  shows: { en: 'Now it shows {time}.', fr: 'Là, il est {time}.', ar: 'هٰذِهِ {time}.' },
  willBe: { en: 'It will be {time}.', fr: 'Il sera {time}.', ar: 'سَتَكُونُ {time}.' },
  ask: { en: 'It is {time}. What time will it be {later}?', fr: 'Il est {time}. Quelle heure sera-t-il {later} ?', ar: 'إِنَّهَا {time}. كَمْ سَتَكُونُ السَّاعَةُ {later}؟' },
  hands: {
    en: 'The short hand shows the hour, and the long hand shows the minutes.',
    fr: 'La petite aiguille montre les heures, et la grande montre les minutes.',
    ar: 'الْعَقْرَبُ الْقَصِيرُ يَدُلُّ عَلَى السَّاعَة، وَالْعَقْرَبُ الطَّوِيلُ يَدُلُّ عَلَى الدَّقَائِق.',
  },
  unknown: { en: '?', fr: '?', ar: '؟' },
  /* For those who listen to the screen */
  clock: { en: 'A clock. Short hand: {hour}. Long hand: {minute} minutes.', fr: 'Une horloge. Petite aiguille : {hour}. Grande aiguille : {minute} minutes.', ar: 'سَاعَة. الْعَقْرَبُ الْقَصِير: {hour}. الْعَقْرَبُ الطَّوِيل: {minute}.' },
  hour: { en: 'Hours', fr: 'Heures', ar: 'السَّاعَات' },
  minute: { en: 'Minutes', fr: 'Minutes', ar: 'الدَّقَائِق' },
  tens: { en: 'Minutes, tens', fr: 'Minutes, dizaines', ar: 'الدَّقَائِق، الْعَشَرَات' },
  ones: { en: 'Minutes, ones', fr: 'Minutes, unités', ar: 'الدَّقَائِق، الْآحَاد' },
  hourHand: { en: 'Short hand', fr: 'Petite aiguille', ar: 'الْعَقْرَبُ الْقَصِير' },
  minuteHand: { en: 'Long hand', fr: 'Grande aiguille', ar: 'الْعَقْرَبُ الطَّوِيل' },
  more: { en: 'Forward', fr: 'En avant', ar: 'إِلَى الْأَمَام' },
  less: { en: 'Back', fr: 'En arrière', ar: 'إِلَى الْخَلْف' },
  done: { en: 'Done', fr: 'C’est fait', ar: 'انْتَهَيْنَا' },
  listen: { en: 'Listen: {text}', fr: 'Écouter : {text}', ar: 'نَسْتَمِع: {text}' },
});

/** What happens at this time of the day. */
export const MOMENT = defineStrings('clock.moment', {
  wake: { en: 'Good morning! Time to get up.', fr: 'Bonjour ! C’est l’heure de se lever.', ar: 'صَبَاحُ الْخَيْر! حَانَ وَقْتُ النُّهُوض.' },
  breakfast: { en: 'Time for breakfast.', fr: 'C’est l’heure du petit-déjeuner.', ar: 'حَانَ وَقْتُ الْفَطُور.' },
  school: { en: 'Time for school.', fr: 'C’est l’heure de l’école.', ar: 'حَانَ وَقْتُ الْمَدْرَسَة.' },
  lunch: { en: 'Time for lunch.', fr: 'C’est l’heure du déjeuner.', ar: 'حَانَ وَقْتُ الْغَدَاء.' },
  play: { en: 'Time for the playground.', fr: 'C’est l’heure d’aller jouer dehors.', ar: 'حَانَ وَقْتُ اللَّعِبِ فِي الْحَدِيقَة.' },
  read: { en: 'Time for a good book.', fr: 'C’est l’heure de lire un bon livre.', ar: 'حَانَ وَقْتُ الْقِرَاءَة.' },
  dinner: { en: 'Time for dinner.', fr: 'C’est l’heure du dîner.', ar: 'حَانَ وَقْتُ الْعَشَاء.' },
  sleep: { en: 'Good night! Time for bed.', fr: 'Bonne nuit ! C’est l’heure de dormir.', ar: 'تُصْبِحُونَ عَلَى خَيْر! حَانَ وَقْتُ النَّوْم.' },
});

/** What to do with a pencil. */
export const PAPER = defineStrings('clock.paper', {
  read: { en: 'What time is it? Write it below the clock.', fr: 'Quelle heure est-il ? Écris-la sous l’horloge.', ar: 'كَمِ السَّاعَة؟ نَكْتُبُ الْوَقْتَ تَحْتَ السَّاعَة.' },
  set: { en: 'Draw the hands: a short one for the hours, a long one for the minutes.', fr: 'Dessine les aiguilles : une petite pour les heures, une grande pour les minutes.', ar: 'نَرْسُمُ الْعَقْرَبَيْن: الْقَصِيرَ لِلسَّاعَاتِ وَالطَّوِيلَ لِلدَّقَائِق.' },
  later: { en: 'What time will it be? Draw the hands and write the time.', fr: 'Quelle heure sera-t-il ? Dessine les aiguilles et écris l’heure.', ar: 'كَمْ سَتَكُونُ السَّاعَة؟ نَرْسُمُ الْعَقْرَبَيْنِ وَنَكْتُبُ الْوَقْت.' },
});
