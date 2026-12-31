import { defineStrings, type Phrase } from '@zero1/i18n';

export const S = defineStrings('match', {
  me: { en: 'Me', fr: 'Moi', ar: 'أَنَا' },
  zero: { en: 'Zero', fr: 'Zéro', ar: 'زِيرُو' },
  one: { en: 'One', fr: 'One', ar: 'وَنْ' },
  moved: { en: '{name}: {move}', fr: '{name} : {move}', ar: '{name}: {move}' },
  tip: { en: 'A good idea: {move}', fr: 'Une bonne idée : {move}', ar: 'فِكْرَةٌ جَيِّدَة: {move}' },
  undone: { en: 'The last move is taken back.', fr: 'Le dernier coup est annulé.', ar: 'تَرَاجَعْنَا عَنِ الْحَرَكَةِ الْأَخِيرَة.' },

  undo: { en: 'Take back', fr: 'Annuler le coup', ar: 'التَّرَاجُعُ عَنِ الْحَرَكَة' },
  again: { en: 'Start again', fr: 'Recommencer', ar: 'مِنَ الْبِدَايَة' },
  withBeside: { en: 'Two children play', fr: 'Jouer à deux enfants', ar: 'اللَّعِبُ بَيْنَ طِفْلَيْن' },

  won: { en: 'Well played! This match is yours.', fr: 'Bien joué ! Cette partie est pour toi.', ar: 'أَحْسَنَّا! هٰذِهِ الْمُبَارَاةُ لَنَا.' },
  lost: { en: 'This time it is {name}. Another match?', fr: 'Cette fois, c’est {name}. On refait une partie ?', ar: 'الْفَائِزُ هٰذِهِ الْمَرَّةَ: {name}. هَلْ نَلْعَبُ مَرَّةً أُخْرَى؟' },
  draw: { en: 'Nobody wins, and both played well!', fr: 'Égalité ! Vous avez bien joué tous les deux.', ar: 'تَعَادُل! لَعِبْنَا جَيِّدًا.' },
  best: { en: 'A draw! Nobody can do better against {name}.', fr: 'Égalité ! Personne ne peut faire mieux contre {name}.', ar: 'تَعَادُل! لَا أَحَدَ يَفُوزُ عَلَى {name}. أَحْسَنَّا!' },
  beside: { en: '{name} wins. Well played, both of you!', fr: '{name} gagne. Bien joué, tous les deux !', ar: 'الْفَائِزُ: {name}. لَعِبْنَا مَعًا لَعِبًا جَمِيلًا!' },
  another: { en: 'Another match', fr: 'Encore une partie', ar: 'مُبَارَاةٌ أُخْرَى' },
  goOn: { en: 'Go on', fr: 'Continuer', ar: 'لِنُتَابِعْ' },
});

/**
 * What is said at the end. A game may have better words: "You have the row!" `{name}` is who has won.
 * `beside` is for a win between two children, `best` for a draw against a friend nobody can beat, who is
 * the `{name}` then.
 */
export type EndingWords = Record<'won' | 'lost' | 'draw' | 'beside' | 'best', Phrase>;
export const ENDING: EndingWords = { won: S.won, lost: S.lost, draw: S.draw, beside: S.beside, best: S.best };
/** In a match between two children the sides are called after the shape of their pieces. */
export const SIDE_NAMES: readonly [Phrase, Phrase] = [S.zero, S.one];
