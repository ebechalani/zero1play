import { defineStrings } from '@zero1/i18n';
import type { EndingWords } from '../kit/match/strings.ts';
import type { Kind } from './board.ts';

export const S = defineStrings('chess', {
  board: { en: 'Chessboard', fr: 'Échiquier', ar: 'لَوْحَةُ الشِّطْرَنْج' },
  holds: { en: '{place}: {what}', fr: '{place} : {what}', ar: '{place}: {what}' },
  canGo: { en: '{place}: {what}, a move is possible', fr: '{place} : {what}, coup possible', ar: '{place}: {what}، الْحَرَكَةُ مُمْكِنَة' },
  empty: { en: 'empty', fr: 'vide', ar: 'فَارِغ' },
  star: { en: 'star', fr: 'étoile', ar: 'نَجْمَة' },
  rock: { en: 'rock', fr: 'rocher', ar: 'صَخْرَة' },
  piece: { en: '{piece}, {side}', fr: '{piece}, {side}', ar: '{piece}، {side}' },
  white: { en: 'White', fr: 'Blancs', ar: 'الْأَبْيَض' },
  black: { en: 'Black', fr: 'Noirs', ar: 'الْأَسْوَد' },
  moved: { en: '{piece} from {from} to {to}', fr: '{piece}, de {from} à {to}', ar: '{piece}، مِنْ {from} إِلَى {to}' },
  took: { en: '{piece} from {from} to {to}, takes {other}', fr: '{piece}, de {from} à {to}, prend {other}', ar: '{piece}، مِنْ {from} إِلَى {to}، وَالْقِطْعَةُ الْمَأْخُوذَة: {other}' },
  castles: { en: 'castling, the king goes to {to}', fr: 'roque, le roi va en {to}', ar: 'تَبْيِيت، الْمَلِكُ إِلَى {to}' },
  taken: { en: 'Taken: {pieces}', fr: 'Pièces prises : {pieces}', ar: 'الْقِطَعُ الْمَأْخُوذَة: {pieces}' },
  become: { en: 'What does the pawn become?', fr: 'Que devient le pion ?', ar: 'مَاذَا يُصْبِحُ الْجُنْدِيّ؟' },
  check: { en: 'Check!', fr: 'Échec !', ar: 'كِشْ مَلِك!' },
  danger: { en: 'Look, {by} can take {mine}!', fr: 'Regarde, {by} peut prendre {mine} !', ar: 'اِنْتِبَاه! {mine} فِي خَطَرٍ مِنَ {by}!' },
  guarded: { en: 'A guard is watching there!', fr: 'Un gardien surveille cette case !', ar: 'هُنَاكَ حَارِسٌ يُرَاقِبُ هٰذَا الْمُرَبَّع!' },
  movesLeft: { en: 'Moves: {used} of {best}', fr: 'Coups : {used} sur {best}', ar: 'الْحَرَكَات: {used} مِنْ {best}' },
  restart: { en: 'Start again', fr: 'Recommencer', ar: 'مِنَ الْبِدَايَة' },
  escaped: { en: 'The king gets away!', fr: 'Le roi s’échappe !', ar: 'الْمَلِكُ يَهْرُب!' },
  stalemate: { en: 'Nobody attacks the king: that is only a draw!', fr: 'Personne n’attaque le roi : ce n’est qu’un pat !', ar: 'لَا أَحَدَ يُهَاجِمُ الْمَلِك: هٰذَا تَعَادُلٌ فَقَط!' },
  mate: { en: 'Checkmate!', fr: 'Échec et mat !', ar: 'كِشْ مَات!' },

  won: { en: 'Checkmate! Well played!', fr: 'Échec et mat ! Bien joué !', ar: 'كِشْ مَات! أَحْسَنَّا!' },
  lost: { en: 'Checkmate! This time {name} has caught your king. Another match?', fr: 'Échec et mat ! Cette fois, {name} a attrapé ton roi. On refait une partie ?', ar: 'كِشْ مَات! الْفَائِزُ هٰذِهِ الْمَرَّةَ: {name}. هَلْ نَلْعَبُ مَرَّةً أُخْرَى؟' },
  beside: { en: 'Checkmate! {name} wins. Well played, both of you!', fr: 'Échec et mat ! Bravo aux {name} ! Bien joué, tous les deux.', ar: 'كِشْ مَات! الْفَائِزُ: {name}. لَعِبْنَا مَعًا لَعِبًا جَمِيلًا!' },
  stuck: { en: 'A draw: the king is safe, but nobody can move. Well played!', fr: 'Pat ! Le roi est à l’abri, mais plus rien ne peut bouger : égalité. Bien joué !', ar: 'تَعَادُل! الْمَلِكُ فِي أَمَان، لٰكِنْ لَا حَرَكَةَ مُمْكِنَة. أَحْسَنَّا!' },
  few: { en: 'A draw: there are too few pieces left for a checkmate. Well played!', fr: 'Égalité ! Il ne reste plus assez de pièces pour un mat. Bien joué !', ar: 'تَعَادُل! الْقِطَعُ الْبَاقِيَةُ لَا تَكْفِي لِكِشْ مَات. أَحْسَنَّا!' },
  long: { en: 'A draw: fifty moves without taking anything. Well played!', fr: 'Égalité ! Cinquante coups sans rien prendre. Bien joué !', ar: 'تَعَادُل! خَمْسُونَ حَرَكَةً بِلَا أَخْذِ أَيِّ قِطْعَة. أَحْسَنَّا!' },
  again: { en: 'A draw: the same position for the third time. Well played!', fr: 'Égalité ! La même position pour la troisième fois. Bien joué !', ar: 'تَعَادُل! الْوَضْعُ نَفْسُهُ لِلْمَرَّةِ الثَّالِثَة. أَحْسَنَّا!' },

  pawnsWon: { en: 'Your pawns have won! Well done!', fr: 'Tes pions ont gagné ! Bravo !', ar: 'فَازَ جُنُودُنَا! أَحْسَنَّا!' },
  pawnsLost: { en: 'This time the pawns of {name} were quicker. Another match?', fr: 'Cette fois, les pions de {name} ont été plus rapides. On refait une partie ?', ar: 'هٰذِهِ الْمَرَّةَ سَبَقَنَا جُنُودُ {name}. هَلْ نَلْعَبُ مَرَّةً أُخْرَى؟' },
  pawnsDraw: { en: 'All the pawns are stuck, so nobody wins. Well played!', fr: 'Plus rien ne peut avancer : égalité ! Bien joué !', ar: 'تَعَادُل! لَا أَحَدَ يَسْتَطِيعُ التَّقَدُّم. أَحْسَنَّا!' },
  pawnsBeside: { en: '{name} wins. Well played, both of you!', fr: 'Bravo aux {name} ! Bien joué, tous les deux.', ar: 'الْفَائِزُ: {name}. لَعِبْنَا مَعًا لَعِبًا جَمِيلًا!' },

  paperOne: { en: 'White moves and gives checkmate in one move. Draw an arrow for this move.', fr: 'Les Blancs jouent et font mat en un coup. Dessine ce coup avec une flèche.', ar: 'دَوْرُ الْأَبْيَض: كِشْ مَات بِحَرَكَةٍ وَاحِدَة. نَرْسُمُ الْحَرَكَةَ بِسَهْم.' },
  paperTwo: { en: 'White moves and gives checkmate in two moves. Draw an arrow for the first move.', fr: 'Les Blancs jouent et font mat en deux coups. Dessine le premier coup avec une flèche.', ar: 'دَوْرُ الْأَبْيَض: كِشْ مَات بِحَرَكَتَيْن. نَرْسُمُ الْحَرَكَةَ الْأُولَى بِسَهْم.' },
  paperMeet: { en: 'Draw the way of the piece to all the stars. Can you do it with as many moves as there are circles?', fr: 'Dessine le chemin de la pièce vers toutes les étoiles. Y arrives-tu avec autant de coups qu’il y a de ronds ?', ar: 'نَرْسُمُ طَرِيقَ الْقِطْعَةِ إِلَى كُلِّ النُّجُوم. هَلْ يَكْفِي عَدَدُ الْحَرَكَاتِ بِقَدْرِ الدَّوَائِر؟' },
});

/** What a piece is called. */
export const NAMES = defineStrings('chess.name', {
  pawn: { en: 'the pawn', fr: 'le pion', ar: 'الْجُنْدِيّ' },
  knight: { en: 'the knight', fr: 'le cavalier', ar: 'الْحِصَان' },
  bishop: { en: 'the bishop', fr: 'le fou', ar: 'الْفِيل' },
  rook: { en: 'the rook', fr: 'la tour', ar: 'الْقَلْعَة' },
  queen: { en: 'the queen', fr: 'la dame', ar: 'الْوَزِير' },
  king: { en: 'the king', fr: 'le roi', ar: 'الْمَلِك' },
} satisfies Record<Kind, object>);
/** The same on a label. */
export const TITLES = defineStrings('chess.title', {
  pawn: { en: 'Pawn', fr: 'Pion', ar: 'الْجُنْدِيّ' },
  knight: { en: 'Knight', fr: 'Cavalier', ar: 'الْحِصَان' },
  bishop: { en: 'Bishop', fr: 'Fou', ar: 'الْفِيل' },
  rook: { en: 'Rook', fr: 'Tour', ar: 'الْقَلْعَة' },
  queen: { en: 'Queen', fr: 'Dame', ar: 'الْوَزِير' },
  king: { en: 'King', fr: 'Roi', ar: 'الْمَلِك' },
} satisfies Record<Kind, object>);
export const MINE = defineStrings('chess.mine', {
  pawn: { en: 'your pawn', fr: 'ton pion', ar: 'جُنْدِيُّنَا' },
  knight: { en: 'your knight', fr: 'ton cavalier', ar: 'حِصَانُنَا' },
  bishop: { en: 'your bishop', fr: 'ton fou', ar: 'فِيلُنَا' },
  rook: { en: 'your rook', fr: 'ta tour', ar: 'قَلْعَتُنَا' },
  queen: { en: 'your queen', fr: 'ta dame', ar: 'وَزِيرُنَا' },
  king: { en: 'your king', fr: 'ton roi', ar: 'مَلِكُنَا' },
} satisfies Record<Kind, object>);
/** How it goes, in one sentence. */
export const WAYS = defineStrings('chess.way', {
  pawn: { en: 'The pawn walks straight on and takes to the side.', fr: 'Le pion avance tout droit et prend en diagonale.', ar: 'الْجُنْدِيُّ يَمْشِي إِلَى الْأَمَام، وَيَأْخُذُ بِشَكْلٍ مَائِل.' },
  knight: { en: 'The knight jumps: two steps, and one to the side.', fr: 'Le cavalier saute : deux pas, et un pas de côté.', ar: 'الْحِصَانُ يَقْفِزُ: خُطْوَتَانِ ثُمَّ خُطْوَةٌ إِلَى الْجَانِب.' },
  bishop: { en: 'The bishop moves diagonally.', fr: 'Le fou se déplace en diagonale.', ar: 'الْفِيلُ يَمْشِي بِشَكْلٍ مَائِل.' },
  rook: { en: 'The rook moves in a straight line.', fr: 'La tour se déplace tout droit.', ar: 'الْقَلْعَةُ تَمْشِي فِي خَطٍّ مُسْتَقِيم.' },
  queen: { en: 'The queen moves in every direction.', fr: 'La dame va dans toutes les directions.', ar: 'الْوَزِيرُ يَمْشِي فِي كُلِّ الِاتِّجَاهَات.' },
  king: { en: 'The king takes one step at a time.', fr: 'Le roi avance d’un seul pas.', ar: 'الْمَلِكُ يَمْشِي خُطْوَةً وَاحِدَة.' },
} satisfies Record<Kind, object>);

/** What is said at the end of a match. */
export const GAME_WORDS: Partial<EndingWords> = { won: S.won, lost: S.lost, beside: S.beside };
export const PAWN_WORDS: Partial<EndingWords> = { won: S.pawnsWon, lost: S.pawnsLost, draw: S.pawnsDraw, beside: S.pawnsBeside };
