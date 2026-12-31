import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'the-same-tower', world: 'logic-lab', template: 'build-the-same-tower', ages: [4, 8], skills: ['planning', 'observation'],
    title: text('Two towers alike', 'Deux tours pareilles', 'بُرْجَانِ مُتَشَابِهَان'),
    resources: [],
  },
  {
    id: 'the-tower-moves-house', world: 'logic-lab', template: 'the-moving-tower', ages: [6, 12], skills: ['planning', 'reasoning'],
    title: text('The tower moves house', 'La tour déménage', 'الْبُرْجُ يُغَيِّرُ بَيْتَه'),
    resources: [],
  },
  {
    id: 'the-ring-stacker', world: 'life-city', template: 'build-the-same-tower', level: 2, ages: [5, 9], skills: ['planning', 'patterns-ab'],
    title: text('Rings on rings', 'Anneau sur anneau', 'حَلَقَةٌ فَوْقَ حَلَقَة'),
    resources: [],
    // Four rings from the beginning, and one more from tower to tower.
    preset: { levels: { 1: { rings: 3, most: 4, rounds: 4 }, 2: { rings: 4, most: 6, rounds: 4 }, 3: { rings: 5, most: 7, rounds: 5 } } },
  },
];

export default games;
