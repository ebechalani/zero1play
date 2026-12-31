import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'how-they-move', world: 'game-garden', template: 'meet-the-pieces', ages: [5, 9], skills: ['board-games', 'planning'],
    title: text('Chess pieces catch stars', 'La chasse aux étoiles', 'قِطَعُ الشِّطْرَنْجِ وَالنُّجُوم'),
    resources: [],
  },
  {
    id: 'battle-of-the-pawns', world: 'game-garden', template: 'battle-of-pawns', ages: [6, 10], skills: ['board-games', 'think-ahead'],
    title: text('Battle of the pawns', 'La bataille des pions', 'مَعْرَكَةُ الْجُنُود'),
    resources: [],
  },
  {
    id: 'checkmate-puzzles', world: 'game-garden', template: 'mate-in-one', ages: [8, 12], skills: ['think-ahead', 'planning'],
    title: text('Catch the king!', 'Attrape le roi !', 'لِنُمْسِكْ بِالْمَلِك!'),
    resources: [],
  },
  {
    id: 'the-royal-game', world: 'game-garden', template: 'chess', ages: [8, 12], skills: ['board-games', 'think-ahead', 'planning'],
    title: text('Chess, the royal game', 'Les échecs, le jeu des rois', 'الشِّطْرَنْج، لُعْبَةُ الْمُلُوك'),
    resources: [],
  },
];

export default games;
