import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-family', world: 'life-city', template: 'family', ages: [6, 12], skills: ['family'],
    title: text('The family tree', 'L’arbre de la famille', 'شَجَرَةُ الْعَائِلَة'),
    resources: [],
  },
];

export default games;
