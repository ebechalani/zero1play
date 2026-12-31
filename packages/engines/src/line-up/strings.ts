import { defineStrings } from '@zero1/i18n';
import type { EndingWords } from '../kit/match/strings.ts';

export const S = defineStrings('line-up', {
  column: { en: 'column {n}', fr: 'colonne {n}', ar: 'الْعَمُودُ {n}' },
  place: { en: 'row {row}, column {col}', fr: 'ligne {row}, colonne {col}', ar: 'الصَّفُّ {row}، الْعَمُودُ {col}' },
  holds: { en: '{place}: {what}', fr: '{place} : {what}', ar: '{place}: {what}' },
  empty: { en: 'empty', fr: 'vide', ar: 'فَارِغ' },
  board: { en: 'Board', fr: 'Plateau', ar: 'اللَّوْحَة' },

  won: { en: 'You have the row! Well done!', fr: 'Ta ligne est complète ! Bravo !', ar: 'اِكْتَمَلَ صَفُّنَا! أَحْسَنَّا!' },
  lost: { en: 'This time the row goes to {name}. Another match?', fr: 'Cette fois, la ligne est pour {name}. On refait une partie ?', ar: 'الصَّفُّ هٰذِهِ الْمَرَّةَ مَعَ {name}. هَلْ نَلْعَبُ مَرَّةً أُخْرَى؟' },
  draw: { en: 'No row for anybody. You both played well!', fr: 'Pas de ligne, égalité ! Bien joué, tous les deux.', ar: 'لَا صَفَّ لِأَحَد. لَعِبْنَا جَيِّدًا!' },
  beside: { en: '{name} has the row! Well played, both of you.', fr: '{name} a sa ligne ! Bien joué, tous les deux.', ar: '{name} مَعَهُ الصَّفّ! لَعِبْنَا مَعًا لَعِبًا جَمِيلًا.' },
});
export const WORDS: Partial<EndingWords> = { won: S.won, lost: S.lost, draw: S.draw, beside: S.beside };
