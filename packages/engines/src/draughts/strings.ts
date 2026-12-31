import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('draughts', {
  board: { en: 'Draughtboard', fr: 'Damier', ar: 'لَوْحَةُ الدَّامَة' },
  holds: { en: '{place}: {what}', fr: '{place} : {what}', ar: '{place}: {what}' },
  canGo: { en: '{place}: {what}, a move is possible', fr: '{place} : {what}, coup possible', ar: '{place}: {what}، الْحَرَكَةُ مُمْكِنَة' },
  empty: { en: 'empty', fr: 'vide', ar: 'فَارِغ' },
  piece: { en: '{piece}, {side}', fr: '{piece}, {side}', ar: '{piece}، {side}' },
  man: { en: 'Piece', fr: 'Pion', ar: 'حَجَر' },
  king: { en: 'King', fr: 'Dame', ar: 'مَلِك' },
  moved: { en: 'from {from} to {to}', fr: 'de {from} à {to}', ar: 'مِنْ {from} إِلَى {to}' },
  took: { en: 'from {from} to {to}, pieces taken: {n}', fr: 'de {from} à {to}, pions pris : {n}', ar: 'مِنْ {from} إِلَى {to}، وَعَدَدُ الْأَحْجَارِ الْمَأْخُوذَة: {n}' },
  taken: { en: 'Pieces taken: {n}', fr: 'Pions pris : {n}', ar: 'الْأَحْجَارُ الْمَأْخُوذَة: {n}' },
  toTake: { en: 'Pieces to take: {n} of {all}', fr: 'Pions pris : {n} sur {all}', ar: 'الْأَحْجَارُ الْمَأْخُوذَة: {n} مِنْ {all}' },

  must: { en: 'A piece can be taken!', fr: 'Il y a un pion à prendre !', ar: 'هُنَاكَ حَجَرٌ نَأْخُذُهُ!' },
  most: { en: 'Another way takes more!', fr: 'Un autre chemin en prend plus !', ar: 'هُنَاكَ طَرِيقٌ نَأْخُذُ بِهِ أَكْثَر!' },
  left: { en: 'Some are still there!', fr: 'Il en reste encore !', ar: 'بَقِيَتْ أَحْجَارٌ عَلَى اللَّوْحَة!' },
  another: { en: 'Which other piece can we give?', fr: 'Quel autre pion peut-on donner ?', ar: 'أَيُّ حَجَرٍ آخَرَ نُعْطِي؟' },
  all: { en: 'All of them in one go!', fr: 'Tous d’un seul coup !', ar: 'كُلُّهَا بِحَرَكَةٍ وَاحِدَة!' },

  long: { en: 'A draw: forty moves of the kings, and nothing was taken. Well played!', fr: 'Égalité ! Quarante coups de dames sans rien prendre. Bien joué !', ar: 'تَعَادُل! تَحَرَّكَتِ الْمُلُوكُ أَرْبَعِينَ مَرَّةً بِلَا أَخْذِ أَيِّ حَجَر. أَحْسَنَّا!' },
  again: { en: 'A draw: the same position for the third time. Well played!', fr: 'Égalité ! La même position pour la troisième fois. Bien joué !', ar: 'تَعَادُل! الْوَضْعُ نَفْسُهُ لِلْمَرَّةِ الثَّالِثَة. أَحْسَنَّا!' },

  paper: { en: 'One ring takes all the bars in one move. Draw its way. Without a crown it only goes up.', fr: 'Un anneau prend toutes les barres en un seul coup. Dessine son chemin. Sans couronne, il va seulement vers le haut.', ar: 'حَلَقَةٌ وَاحِدَةٌ تَأْخُذُ كُلَّ الْأَحْجَارِ ذَاتِ الْخَطِّ بِحَرَكَةٍ وَاحِدَة. نَرْسُمُ طَرِيقَهَا. بِلَا تَاجٍ تَتَحَرَّكُ إِلَى الْأَعْلَى فَقَط.' },
  paperFirst: { en: 'Give one ring away first, so that the next move takes all the bars. Draw an arrow for the first move.', fr: 'Donne d’abord un anneau pour prendre ensuite toutes les barres en un seul coup. Dessine le premier coup avec une flèche.', ar: 'نُعْطِي حَلَقَةً أَوَّلًا، ثُمَّ نَأْخُذُ كُلَّ الْأَحْجَارِ ذَاتِ الْخَطِّ بِحَرَكَةٍ وَاحِدَة. نَرْسُمُ الْحَرَكَةَ الْأُولَى بِسَهْم.' },
});
