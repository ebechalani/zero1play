import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-map-colors', world: 'logic-lab', template: 'map-colors', ages: [6, 12], skills: ['reasoning'],
    title: text('Colour the map', 'Colorie la carte', 'لِنُلَوِّنِ الْخَرِيطَة'),
    resources: [],
  },
];

export default games;
