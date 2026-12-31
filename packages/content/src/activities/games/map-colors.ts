import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'an-island-of-colours', world: 'creative-studio', template: 'colour-the-island', ages: [5, 8], skills: ['colours', 'reasoning'],
    title: text('An island of colours', 'Une île tout en couleurs', 'جَزِيرَةُ الْأَلْوَان'),
    resources: [],
    // For the younger ones: there is a colour to spare until the last rounds of the last level.
    preset: { levels: { 1: { colours: 'spare' }, 2: { places: 8, colours: 'spare' }, 3: { places: 12, colours: 'mixed' } } },
    background: 'bg-beach',
  },
  {
    id: 'no-twins-side-by-side', world: 'logic-lab', template: 'colour-the-island', level: 2, ages: [6, 10], skills: ['reasoning'],
    title: text('No twins side by side', 'Pas de jumeaux côte à côte', 'لَا تَوْأَمَيْنِ جَنْبًا إِلَى جَنْب'),
    resources: [],
  },
  {
    id: 'the-rope-of-lamps', world: 'logic-lab', template: 'colour-the-lamps', ages: [7, 12], skills: ['reasoning'],
    title: text('The rope of lamps', 'La guirlande de lampes', 'حَبْلُ الْمَصَابِيح'),
    resources: [],
  },
];

export default games;
