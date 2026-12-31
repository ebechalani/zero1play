import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-map', world: 'discovery-world', template: 'map', ages: [6, 12], skills: ['continents'],
    title: text('On the map', 'Sur la carte', 'عَلَى الْخَرِيطَة'),
    resources: [],
  },
];

export default games;
