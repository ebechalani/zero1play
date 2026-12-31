import { defineStrings } from '@zero1/i18n';
import type { EndingWords } from '../kit/match/strings.ts';

export const S = defineStrings('mancala', {
  board: { en: 'Board with seeds', fr: 'Plateau de graines', ar: 'لَوْحَةُ الْبُذُور' },
  pit: { en: 'pit {n}', fr: 'trou {n}', ar: 'الْحُفْرَةُ {n}' },
  holds: { en: '{name}, pit {pit}, seeds: {n}', fr: '{name}, trou {pit}, graines : {n}', ar: '{name}، الْحُفْرَةُ {pit}، الْبُذُورُ: {n}' },
  harvest: { en: 'pit {pit}, harvest: {n}', fr: 'trou {pit}, récolte : {n}', ar: 'الْحُفْرَةُ {pit}، الْحَصَادُ: {n}' },
  store: { en: '{name}, harvested: {n}', fr: '{name}, récolte : {n}', ar: '{name}، الْحَصَادُ: {n}' },

  feed: { en: 'The other side has no seeds left. Let’s sow some over there!', fr: 'Il n’y a plus de graines en face. Semons-en là-bas !', ar: 'لَا بُذُورَ فِي الْجِهَةِ الْمُقَابِلَة. لِنَزْرَعْ بَعْضَهَا هُنَاكَ!' },
  spared: { en: 'These seeds stay, so that both can go on playing.', fr: 'Ces graines restent là, pour que chacun puisse encore jouer.', ar: 'هٰذِهِ الْبُذُورُ تَبْقَى، لِكَيْ نُتَابِعَ اللَّعِبَ مَعًا.' },
  gather: { en: 'Everybody keeps the seeds on their side.', fr: 'Chacun garde les graines de son côté.', ar: 'كُلُّ لَاعِبٍ يَأْخُذُ الْبُذُورَ الَّتِي فِي جِهَتِهِ.' },
  tip: { en: 'From here, the last seed brings a harvest!', fr: 'D’ici, la dernière graine fait une récolte !', ar: 'الْبَذْرَةُ الْأَخِيرَةُ مِنْ هُنَا تَأْتِي بِالْحَصَاد!' },

  won: { en: 'You have harvested more seeds! Well done!', fr: 'Tu as récolté plus de graines ! Bravo !', ar: 'حَصَدْنَا بُذُورًا أَكْثَر! أَحْسَنَّا!' },
  lost: { en: 'This time {name} has more seeds. Another match?', fr: 'Cette fois, {name} a plus de graines. On refait une partie ?', ar: 'الْبُذُورُ الْأَكْثَرُ هٰذِهِ الْمَرَّةَ مَعَ {name}. هَلْ نَلْعَبُ مَرَّةً أُخْرَى؟' },
  draw: { en: 'Both have the same number of seeds. Well played!', fr: 'Vous avez autant de graines l’un que l’autre. Bien joué !', ar: 'الْبُذُورُ مُتَسَاوِيَة! لَعِبْنَا جَيِّدًا.' },
  beside: { en: '{name} has more seeds! Well played, both of you.', fr: '{name} a plus de graines ! Bien joué, tous les deux.', ar: 'الْبُذُورُ الْأَكْثَرُ مَعَ {name}! لَعِبْنَا مَعًا لَعِبًا جَمِيلًا.' },
});
export const WORDS: Partial<EndingWords> = { won: S.won, lost: S.lost, draw: S.draw, beside: S.beside };
