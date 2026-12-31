import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'the-taxi-wants-to-leave', world: 'logic-lab', template: 'let-the-taxi-out', ages: [5, 8], skills: ['planning'],
    title: text('The taxi wants to leave', 'Le taxi veut partir', 'التَّاكْسِي يُرِيدُ الْخُرُوج'),
    resources: [],
  },
  {
    id: 'stuck-in-the-car-park', world: 'logic-lab', template: 'let-the-taxi-out', ages: [7, 12], level: 2, skills: ['planning', 'reasoning'], preset: { around: 'beach' },
    title: text('Stuck in the car park', 'Coincé au parking', 'زَحْمَةٌ فِي الْمَوْقِف'),
    resources: [],
  },
  {
    id: 'the-great-jam', world: 'life-city', template: 'let-the-taxi-out', ages: [9, 12], level: 3, skills: ['planning', 'reasoning'], preset: { around: 'city' },
    title: text('The great jam', 'Le grand embouteillage', 'الزَّحْمَةُ الْكُبْرَى'),
    resources: [],
  },
];

export default games;
