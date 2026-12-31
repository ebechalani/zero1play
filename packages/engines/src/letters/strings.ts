// What children read and hear on the stage and on paper.
import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('letters', {
  listen: { en: 'Hear the word', fr: 'Écouter le mot', ar: 'لِنَسْمَعِ الْكَلِمَة' },
  word: { en: 'The word', fr: 'Le mot', ar: 'الْكَلِمَة' },
  gap: { en: 'Place {n}: a letter is missing', fr: 'Place {n} : il manque une lettre', ar: 'الْمَكَانُ {n}: يَنْقُصُ حَرْف' },
  letters: { en: 'Letters to choose from', fr: 'Les lettres à choisir', ar: 'حُرُوفٌ نَخْتَارُ مِنْهَا' },
  howTo: {
    en: 'Press Enter or type the letter to put it into the word.',
    fr: 'Appuie sur Entrée ou tape la lettre pour la mettre dans le mot.',
    ar: 'نَضْغَطُ عَلَى مِفْتَاحِ الْإِدْخَالِ أَوْ نَكْتُبُ الْحَرْفَ لِنَضَعَهُ فِي الْكَلِمَة.',
  },
  fits: { en: '{letter} fits.', fr: '{letter} : c’est la bonne lettre.', ar: '{letter}: حَرْفٌ مُنَاسِب.' },
  tryAgain: { en: 'Not {letter}. Try another letter.', fr: 'Pas {letter}. Essaie une autre lettre.', ar: 'لَيْسَ {letter}. لِنُجَرِّبْ حَرْفًا آخَر.' },
  hidden: { en: 'A hidden word. Letters found: {done} of {count}', fr: 'Un mot caché. Lettres trouvées : {done} sur {count}', ar: 'كَلِمَةٌ مَخْفِيَّة. الْحُرُوفُ الَّتِي وَجَدْنَاهَا: {done} مِنْ {count}' },
  grows: { en: '{letter} is in the word. A flower grows.', fr: '{letter} est dans le mot. Une fleur pousse.', ar: '{letter} فِي الْكَلِمَة. تَنْمُو زَهْرَة.' },
  cloud: { en: '{letter} is not in the word. Clouds: {n} of {most}', fr: '{letter} n’est pas dans le mot. Nuages : {n} sur {most}', ar: '{letter} لَيْسَ فِي الْكَلِمَة. الْغُيُوم: {n} مِنْ {most}' },
  rain: { en: 'It is raining, and all the flowers bloom. The word is: {word}', fr: 'Il pleut, et toutes les fleurs s’ouvrent. Le mot est : {word}', ar: 'إِنَّهَا تُمْطِرُ، وَكُلُّ الْأَزْهَارِ تَتَفَتَّح. الْكَلِمَةُ هِيَ: {word}' },
  clue: { en: 'What we know about the word', fr: 'Ce que l’on sait du mot', ar: 'مَا نَعْرِفُهُ عَنِ الْكَلِمَة' },
  lookFor: { en: 'We are looking for: {letter}', fr: 'On cherche : {letter}', ar: 'نَبْحَثُ عَنْ: {letter}' },
  found: { en: 'Found: {done} of {count}', fr: 'Trouvés : {done} sur {count}', ar: 'وَجَدْنَا: {done} مِنْ {count}' },
  has: { en: '{letter} is in “{word}”.', fr: '{letter} est dans « {word} ».', ar: '{letter} فِي «{word}».' },
  hasNot: { en: '{letter} is not there in “{word}”.', fr: '{letter} n’est pas là dans « {word} ».', ar: '{letter} لَيْسَ هُنَا فِي «{word}».' },
  right: { en: 'right', fr: 'juste', ar: 'صَحِيح' },
  lookHere: { en: 'look here', fr: 'regarde ici', ar: 'لِنَنْظُرْ هُنَا' },

  paperMissing: { en: 'Write the missing letters.', fr: 'Écris les lettres qui manquent.', ar: 'نَكْتُبُ الْحُرُوفَ النَّاقِصَة.' },
  paperGuess: {
    en: 'Which word is hiding? Its letters are on the clouds, and two are too many. Colour the flower when you know it.',
    fr: 'Quel mot se cache ici ? Ses lettres sont sur les nuages, et il y en a deux de trop. Colorie la fleur quand tu as trouvé.',
    ar: 'أَيُّ كَلِمَةٍ تَخْتَبِئُ هُنَا؟ حُرُوفُهَا عَلَى الْغُيُوم، وَمَعَهَا حَرْفَانِ زَائِدَان. نُلَوِّنُ الزَّهْرَةَ عِنْدَمَا نَعْرِفُهَا.',
  },
  paperBalloons: { en: 'Tick the words with these letters, and circle the letters.', fr: 'Coche les mots où se trouvent ces lettres, et entoure-les.', ar: 'نَضَعُ عَلَامَةً تَحْتَ الْكَلِمَاتِ الَّتِي فِيهَا هٰذِهِ الْحُرُوف، ثُمَّ نُحِيطُ الْحُرُوفَ بِدَائِرَة.' },
  paperBuild: { en: 'Put the letters in order and write the word.', fr: 'Remets les lettres dans l’ordre et écris le mot.', ar: 'نُرَتِّبُ الْحُرُوفَ وَنَكْتُبُ الْكَلِمَة.' },
});
