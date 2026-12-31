import { defineStrings, type Phrase } from '@zero1/i18n';
import type { EndingWords } from '../kit/match/strings.ts';
import type { MillRules } from './rules.ts';

export const S = defineStrings('mill', {
  board: { en: 'Board', fr: 'Plateau', ar: 'اللَّوْحَة' },
  place: { en: 'row {row}, column {col}', fr: 'ligne {row}, colonne {col}', ar: 'الصَّفُّ {row}، الْعَمُودُ {col}' },
  holds: { en: '{place}: {what}', fr: '{place} : {what}', ar: '{place}: {what}' },
  canGo: { en: '{place}: {what}, a piece can go here', fr: '{place} : {what}, un pion peut aller ici', ar: '{place}: {what}، يُمْكِنُ وَضْعُ قِطْعَةٍ هُنَا' },
  canTake: { en: '{place}: {what}, can be taken', fr: '{place} : {what}, peut être pris', ar: '{place}: {what}، يُمْكِنُ أَخْذُهَا' },
  empty: { en: 'empty', fr: 'vide', ar: 'فَارِغ' },
  slid: { en: 'from {from} to {to}', fr: 'de {from} à {to}', ar: 'مِنْ {from} إِلَى {to}' },
  took: { en: 'takes the piece on {place}', fr: 'prend le pion : {place}', ar: 'أَخْذُ الْقِطْعَة: {place}' },
  waiting: { en: '{name}: {n} pieces still wait, {taken} taken', fr: '{name} : pions en attente {n}, pions pris {taken}', ar: '{name}: الْقِطَعُ الْمُنْتَظِرَة {n}، الْقِطَعُ الْمَأْخُوذَة {taken}' },

  take: { en: 'A mill! Now take a piece.', fr: 'Un moulin ! Prends un pion.', ar: 'طَاحُونَة! الْآنَ نَأْخُذُ قِطْعَة.' },
  slide: { en: 'Now the pieces slide along the lines.', fr: 'Maintenant, les pions glissent le long des lignes.', ar: 'الْآنَ تَنْزَلِقُ الْقِطَعُ عَلَى الْخُطُوط.' },
  fly: { en: 'Only three pieces left. Now they can fly!', fr: 'Plus que trois pions. Maintenant, ils peuvent voler !', ar: 'بَقِيَتْ ثَلَاثُ قِطَع. الْآنَ يُمْكِنُهَا أَنْ تَطِير!' },
  safe: { en: 'This piece is safe in its mill.', fr: 'Ce pion est à l’abri dans son moulin.', ar: 'هٰذِهِ الْقِطْعَةُ آمِنَةٌ فِي طَاحُونَتِهَا.' },

  lineWon: { en: 'Three in a line! Well done!', fr: 'Trois pions alignés ! Bravo !', ar: 'ثَلَاثُ قِطَعٍ عَلَى خَطٍّ وَاحِد! أَحْسَنَّا!' },
  lineLost: { en: 'This time {name} has the line. Another match?', fr: 'Cette fois, la ligne est pour {name}. On refait une partie ?', ar: 'الْخَطُّ هٰذِهِ الْمَرَّةَ مَعَ {name}. هَلْ نَلْعَبُ مَرَّةً أُخْرَى؟' },
  lineBeside: { en: '{name} has the line! Well played, both of you.', fr: '{name} a la ligne ! Bien joué, tous les deux.', ar: '{name} مَعَهُ الْخَطّ! لَعِبْنَا مَعًا لَعِبًا جَمِيلًا.' },
  fewWon: { en: 'The other side has only two pieces left. You win!', fr: 'En face, il ne reste que deux pions. Tu as gagné !', ar: 'لَمْ يَبْقَ أَمَامَنَا إِلَّا قِطْعَتَان. فُزْنَا!' },
  fewLost: { en: 'You have two pieces left, so {name} wins this time. Another match?', fr: 'Il te reste deux pions : cette fois, {name} gagne. On refait une partie ?', ar: 'بَقِيَتْ لَنَا قِطْعَتَان، وَالْفَائِزُ {name}. هَلْ نَلْعَبُ مَرَّةً أُخْرَى؟' },
  stuckWon: { en: 'The other pieces cannot move any more. You win!', fr: 'En face, plus aucun pion ne peut bouger. Tu as gagné !', ar: 'لَا حَرَكَةَ لِلْقِطَعِ الْأُخْرَى. فُزْنَا!' },
  stuckLost: { en: 'Your pieces cannot move any more, so {name} wins. Another match?', fr: 'Tes pions ne peuvent plus bouger : {name} gagne. On refait une partie ?', ar: 'لَا حَرَكَةَ لِقِطَعِنَا، وَالْفَائِزُ {name}. هَلْ نَلْعَبُ مَرَّةً أُخْرَى؟' },
  stuckBeside: { en: 'All ways are closed: {name} wins. Well played, both of you!', fr: 'Tous les chemins sont fermés : {name} gagne. Bien joué, tous les deux !', ar: 'كُلُّ الطُّرُقِ مُغْلَقَة، وَالْفَائِزُ: {name}. لَعِبْنَا مَعًا لَعِبًا جَمِيلًا!' },
  long: { en: 'So many moves without a mill: nobody wins. Well played!', fr: 'Tant de coups sans moulin : égalité ! Bien joué !', ar: 'تَعَادُل! حَرَكَاتٌ كَثِيرَةٌ بِلَا طَاحُونَة. أَحْسَنَّا!' },
  again: { en: 'The same picture for the third time: nobody wins. Well played!', fr: 'La même position pour la troisième fois : égalité ! Bien joué !', ar: 'تَعَادُل! الْوَضْعُ نَفْسُهُ لِلْمَرَّةِ الثَّالِثَة. أَحْسَنَّا!' },

  history: { en: 'The Romans already played mill games, two thousand years ago.', fr: 'Les Romains jouaient déjà à des jeux de moulin, il y a deux mille ans.', ar: 'لَعِبَ الرُّومَانُ أَلْعَابَ الطَّاحُونَةِ قَبْلَ أَلْفَيْ سَنَة.' },

  paper: { en: 'Play in twos, with {n} buttons, beans or paper pieces each.', fr: 'Jouez à deux, avec {n} boutons, haricots ou jetons en papier chacun.', ar: 'نَلْعَبُ اثْنَيْنِ اثْنَيْن. عَدَدُ الْأَزْرَارِ أَوِ الْقِطَعِ لِكُلِّ لَاعِب: {n}.' },
  paperPut: { en: 'Put your pieces on the circles in turn.', fr: 'Posez vos pions sur les ronds, chacun son tour.', ar: 'نَضَعُ الْقِطَعَ عَلَى الدَّوَائِر، وَاحِدَةً بَعْدَ وَاحِدَة.' },
  paperSlide: { en: 'When all lie there, slide one along a line to the next free circle.', fr: 'Quand tout est posé, faites glisser un pion vers le rond libre voisin.', ar: 'بَعْدَ وَضْعِ كُلِّ الْقِطَعِ نُحَرِّكُ قِطْعَةً عَلَى الْخَطِّ إِلَى دَائِرَةٍ فَارِغَةٍ بِجَانِبِهَا.' },
  paperLine: { en: 'Three in a line win!', fr: 'Trois pions alignés : c’est gagné !', ar: 'الْفَوْزُ لِثَلَاثِ قِطَعٍ عَلَى خَطٍّ وَاحِد!' },
  paperTake: { en: 'Three in a line are a mill: take a piece of the other one. Whoever has only two left has lost.', fr: 'Trois pions alignés font un moulin : prenez un pion à l’autre. Qui n’en a plus que deux a perdu.', ar: 'ثَلَاثُ قِطَعٍ عَلَى خَطٍّ وَاحِدٍ طَاحُونَة: نَأْخُذُ قِطْعَةً مِنَ الْآخَر. الْخَاسِرُ مَنْ بَقِيَتْ لَهُ قِطْعَتَان.' },
  paperFind: { en: 'Where does the next ring make three in a line? Draw it there.', fr: 'Où poser le prochain anneau pour en aligner trois ? Dessine-le.', ar: 'أَيْنَ نَضَعُ الْحَلْقَةَ التَّالِيَةَ لِنَصُفَّ ثَلَاثَ حَلَقَات؟ نَرْسُمُهَا هُنَاك.' },
});

/** One text after the other. */
const joined = (one: Phrase, two: Phrase): Phrase => ({ id: `${one.id}+${two.id}`, en: `${one.en} ${two.en}`, fr: `${one.fr} ${two.fr}`, ar: `${one.ar} ${two.ar}` });

/** What is said at the end, by the reason for it. */
export function wordsFor(reason: ReturnType<MillRules['reason']>, history: boolean): Partial<EndingWords> {
  const words: Partial<EndingWords> =
    reason === 'mill' ? { won: S.lineWon, lost: S.lineLost, beside: S.lineBeside }
    : reason === 'few' ? { won: S.fewWon, lost: S.fewLost }
    : reason === 'stuck' ? { won: S.stuckWon, lost: S.stuckLost, beside: S.stuckBeside }
    : {};
  const all: Partial<EndingWords> = { draw: reason === 'long' ? S.long : S.again, ...words };
  if (!history) return all;
  // After a lost match somebody first has to choose what comes next.
  return Object.fromEntries(Object.entries(all).map(([kind, phrase]) => [kind, kind === 'lost' ? phrase : joined(phrase, S.history)]));
}
