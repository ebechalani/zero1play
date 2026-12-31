import { defineStrings } from '@zero1/i18n';
import type { EndingWords } from '../kit/match/strings.ts';
import type { Game } from './nim.ts';

export const S = defineStrings('last-marble', {
  board: { en: 'Marbles', fr: 'Billes', ar: 'الْكُلَل' },
  take: { en: 'Take {n}', fr: 'Prendre {n}', ar: 'نَأْخُذُ {n}' },
  far: { en: 'Marble {n}, too far away', fr: 'Bille {n}, trop loin', ar: 'الْكُلَّةُ {n}، بَعِيدَة' },
  inRow: { en: 'Row {row}: {what}', fr: 'Rangée {row} : {what}', ar: 'الصَّفُّ {row}: {what}' },
  left: { en: 'Marbles left: {n}', fr: 'Billes restantes : {n}', ar: 'الْكُلَلُ الْبَاقِيَة: {n}' },
  taken: { en: 'take {n}, {left} left', fr: 'prendre {n}, reste {left}', ar: 'أَخْذُ {n}، الْبَاقِي {left}' },
  trick: { en: 'A good trick: leave {n}!', fr: 'Une bonne astuce : laisses-en {n} !', ar: 'حِيلَةٌ جَيِّدَة: نَتْرُكُ {n}!' },
  /** Where the last marble is asleep, and nobody wants it. */
  trickOne: { en: 'A good trick: leave just one!', fr: 'Une bonne astuce : laisses-en une seule !', ar: 'حِيلَةٌ جَيِّدَة: نَتْرُكُ وَاحِدَةً فَقَط!' },
  twins: { en: 'A good trick: leave two equal rows!', fr: 'Une bonne astuce : laisse deux rangées pareilles !', ar: 'حِيلَةٌ جَيِّدَة: نَتْرُكُ صَفَّيْنِ مُتَسَاوِيَيْن!' },

  asleep: { en: 'You win! The sleepy marble is not yours.', fr: 'Gagné ! La bille endormie n’est pas pour toi.', ar: 'فُزْنَا! الْكُلَّةُ النَّائِمَةُ لَيْسَتْ لَنَا.' },
  woken: { en: 'This time the last marble is yours, and {name} wins. Another match?', fr: 'Cette fois, la dernière bille est pour toi : {name} gagne. On refait une partie ?', ar: 'الْكُلَّةُ الْأَخِيرَةُ لَنَا، وَالْفَائِزُ {name}. هَلْ نَلْعَبُ مَرَّةً أُخْرَى؟' },
  golden: { en: 'The last marble is yours! Well done!', fr: 'La dernière bille est à toi ! Bravo !', ar: 'الْكُلَّةُ الْأَخِيرَةُ لَنَا! أَحْسَنَّا!' },
  missed: { en: 'This time {name} has the last marble. Another match?', fr: 'Cette fois, la dernière bille est pour {name}. On refait une partie ?', ar: 'الْكُلَّةُ الْأَخِيرَةُ هٰذِهِ الْمَرَّةَ مَعَ {name}. هَلْ نَلْعَبُ مَرَّةً أُخْرَى؟' },
  beside: { en: '{name} wins! Well played, both of you.', fr: '{name} gagne ! Bien joué, tous les deux.', ar: 'الْفَائِزُ: {name}! لَعِبْنَا مَعًا لَعِبًا جَمِيلًا.' },
});
export const WORDS: Record<Game['last'], Partial<EndingWords>> = {
  loses: { won: S.asleep, lost: S.woken, beside: S.beside },
  wins: { won: S.golden, lost: S.missed, beside: S.beside },
};
