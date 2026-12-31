import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'hop-and-take', world: 'game-garden', template: 'draughts', ages: [6, 10], skills: ['board-games', 'think-ahead'],
    title: text('Hop and take!', 'Saute et prends !', 'لِنَقْفِزْ وَنَأْخُذ!'),
    resources: [],
  },
  {
    id: 'take-them-all', world: 'game-garden', template: 'draughts-puzzle', ages: [7, 12], skills: ['think-ahead', 'planning'],
    title: text('Take them all!', 'Prends-les tous !', 'لِنَأْخُذْهَا كُلَّهَا!'),
    resources: [],
  },
  {
    id: 'draughts-for-experts', world: 'game-garden', template: 'draughts', level: 3, ages: [8, 12], skills: ['board-games', 'think-ahead', 'planning'],
    title: text('Draughts with flying kings', 'Les dames volantes', 'الدَّامَةُ وَالْمُلُوكُ الطَّائِرَة'),
    resources: [], preset: { rules: 'flying' },
  },
];

export default games;
