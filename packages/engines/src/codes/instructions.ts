// The one sentence of the friend. It changes with what there is to do at a level.
import type { LocalizedText } from '@zero1/core';
import { text } from '../kit/pictures.ts';
import type { Task } from './rounds.ts';

type Sentences = Record<Task, LocalizedText>;

export const SENTENCES: Record<'brailleLetters' | 'brailleWords' | 'morseLetters' | 'morseWords' | 'roman' | 'binary', Sentences> = {
  brailleLetters: {
    read: text('Which letter has these dots?', 'Quelle lettre a ces points ?', 'أَيُّ حَرْفٍ لَهُ هٰذِهِ النِّقَاط؟'),
    write: text('Press the dots of the letter!', 'Appuie sur les points de la lettre !', 'لِنَضْغَطْ عَلَى نِقَاطِ الْحَرْف!'),
    both: text('Let’s read and write letters made of dots!', 'Lis et écris des lettres en points !', 'لِنَقْرَأْ وَنَكْتُبْ حُرُوفًا مِنْ نِقَاط!'),
  },
  brailleWords: {
    read: text('Which word do the dots make?', 'Quel mot forment les points ?', 'أَيُّ كَلِمَةٍ تَرْسُمُهَا النِّقَاط؟'),
    write: text('Let’s write the word with dots!', 'Écris le mot avec des points !', 'لِنَكْتُبِ الْكَلِمَةَ بِالنِّقَاط!'),
    both: text('Let’s read and write words made of dots!', 'Lis et écris des mots en points !', 'لِنَقْرَأْ وَنَكْتُبْ كَلِمَاتٍ مِنْ نِقَاط!'),
  },
  morseLetters: {
    read: text('Short or long? Which letter do you hear?', 'Court ou long ? Quelle lettre entends-tu ?', 'قَصِيرٌ أَمْ طَوِيل؟ أَيَّ حَرْفٍ نَسْمَع؟'),
    write: text('Let’s send the letter: short or long!', 'Envoie la lettre : court ou long !', 'لِنُرْسِلِ الْحَرْف: قَصِيرٌ أَوْ طَوِيل!'),
    both: text('Short or long? Let’s read and send letters!', 'Court ou long ? Lis et envoie des lettres !', 'قَصِيرٌ أَمْ طَوِيل؟ لِنَقْرَأِ الْحُرُوفَ وَنُرْسِلْهَا!'),
  },
  morseWords: {
    read: text('A message! Which word is it?', 'Un message ! Quel est ce mot ?', 'وَصَلَتْنَا رِسَالَة! مَا هٰذِهِ الْكَلِمَة؟'),
    write: text('Let’s send the word, letter by letter!', 'Envoie le mot, lettre par lettre !', 'لِنُرْسِلِ الْكَلِمَةَ حَرْفًا حَرْفًا!'),
    both: text('Let’s read messages and send our own!', 'Lis les messages et envoie les tiens !', 'لِنَقْرَأِ الرَّسَائِلَ وَنُرْسِلْ رَسَائِلَنَا!'),
  },
  roman: {
    read: text('The Romans wrote a number. Which one?', 'Les Romains ont écrit un nombre. Lequel ?', 'كَتَبَ الرُّومَانُ عَدَدًا. مَا هُوَ؟'),
    write: text('Let’s write the number as the Romans did!', 'Écris le nombre comme les Romains !', 'لِنَكْتُبِ الْعَدَدَ كَمَا كَتَبَهُ الرُّومَان!'),
    both: text('Romans wrote numbers with letters. Let’s try it!', 'Les Romains écrivaient les nombres en lettres. Essaie !', 'كَتَبَ الرُّومَانُ الْأَعْدَادَ بِالْحُرُوف. لِنُجَرِّبْ ذٰلِكَ!'),
  },
  binary: {
    read: text('The bright lamps add up. Which number is it?', 'Additionne les lampes allumées. Quel nombre est-ce ?', 'لِنَجْمَعِ الْمَصَابِيحَ الْمُضِيئَة. مَا هُوَ الْعَدَد؟'),
    write: text('Let’s light the lamps that make the number!', 'Allume les lampes qui font le nombre !', 'لِنُضِئِ الْمَصَابِيحَ الَّتِي تُكَوِّنُ الْعَدَد!'),
    both: text('Lamps make numbers. Let’s light them and read them!', 'Les lampes font des nombres. Allume et lis !', 'الْمَصَابِيحُ تُكَوِّنُ الْأَعْدَاد. لِنُضِئْهَا وَنَقْرَأْهَا!'),
  },
};
