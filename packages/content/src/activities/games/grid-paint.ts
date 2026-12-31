import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-grid-paint', world: 'creative-studio', template: 'grid-paint', ages: [4, 11], skills: ['symmetry'],
    title: text('Colour the squares', 'Colorie les cases', 'لِنُلَوِّنِ الْمُرَبَّعَات'),
    resources: [],
  },
];

export default games;
