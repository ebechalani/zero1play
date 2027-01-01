import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('jigsaw', {
  piece: { en: 'Piece {n}', fr: 'Pièce {n}', ar: 'اَلْقِطْعَةُ {n}' },
  place: { en: 'Place {n}', fr: 'Place {n}', ar: 'اَلْمَكَانُ {n}' },
  look: { en: 'Look at the picture', fr: 'Regarder l’image', ar: 'نَنْظُرُ إِلَى الصُّورَة' },
  hintPiece: { en: 'Take the piece that glows.', fr: 'Prends la pièce qui brille.', ar: 'لِنَأْخُذِ الْقِطْعَةَ الْمُضِيئَة.' },
  hintPlace: { en: 'This piece belongs where the frame glows.', fr: 'Cette pièce va là où le cadre brille.', ar: 'مَكَانُ هٰذِهِ الْقِطْعَةِ يُضِيءُ فِي الْإِطَار.' },
  waiting: { en: '{n} more pieces are waiting', fr: 'Encore {n} pièces à venir', ar: 'قِطَعٌ أُخْرَى تَنْتَظِر: {n}' },
  tile: { en: 'Tile {n}', fr: 'Carreau {n}', ar: 'اَلْمُرَبَّعُ {n}' },
  stuck: { en: 'Tile {n}, cannot move now', fr: 'Carreau {n}, bloqué pour l’instant', ar: 'اَلْمُرَبَّعُ {n}، لَا يَتَحَرَّكُ الْآن' },
  board: { en: 'The board. Arrow keys slide a tile into the empty place.', fr: 'Le plateau. Les flèches font glisser un carreau dans la case vide.', ar: 'اَللَّوْح. تُحَرِّكُ الْأَسْهُمُ مُرَبَّعًا إِلَى الْخَانَةِ الْفَارِغَة.' },
  moved: { en: 'Tile {n} has moved.', fr: 'Le carreau {n} a glissé.', ar: 'تَحَرَّكَ الْمُرَبَّعُ {n}.' },
});

export const PAPER = defineStrings('jigsaw.paper', {
  cut: { en: 'Cut out the pieces and mix them.', fr: 'Découpe les pièces et mélange-les.', ar: 'نَقُصُّ الْقِطَعَ وَنَخْلِطُهَا.' },
  glue: { en: 'Glue the pieces into the frame. What do you see?', fr: 'Colle les pièces dans le cadre. Que vois-tu ?', ar: 'نُلْصِقُ الْقِطَعَ فِي الْإِطَار. مَاذَا نَرَى؟' },
});
